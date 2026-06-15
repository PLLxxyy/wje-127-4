import { Router, Response } from 'express';
import db from '../db';
import { AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/notifications - 获取通知列表（学生端）
router.get('/', (req: AuthRequest, res: Response) => {
  try {
    const user = db.prepare('SELECT building FROM users WHERE id = ?').get(req.userId!) as { building: string | null } | undefined;
    const userBuilding = user?.building;

    let sql = `
      SELECT n.*, u.name as admin_name,
        CASE WHEN nr.id IS NOT NULL THEN 1 ELSE 0 END as is_read,
        nr.read_at
      FROM notifications n
      JOIN users u ON n.admin_id = u.id
      LEFT JOIN notification_reads nr ON n.id = nr.notification_id AND nr.user_id = ?
      WHERE (n.building IS NULL OR n.building = ?)
      ORDER BY n.created_at DESC
    `;

    const notifications = db.prepare(sql).all(req.userId!, userBuilding || '') as Record<string, unknown>[];

    const unreadCount = notifications.filter((n) => !n.is_read).length;

    res.json({ notifications, unreadCount });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '获取通知列表失败';
    res.status(500).json({ error: message });
  }
});

// GET /api/notifications/:id - 获取通知详情
router.get('/:id', (req: AuthRequest, res: Response) => {
  try {
    const notification = db.prepare(`
      SELECT n.*, u.name as admin_name
      FROM notifications n
      JOIN users u ON n.admin_id = u.id
      WHERE n.id = ?
    `).get(req.params.id) as Record<string, unknown> | undefined;

    if (!notification) {
      res.status(404).json({ error: '通知不存在' });
      return;
    }

    const user = db.prepare('SELECT building FROM users WHERE id = ?').get(req.userId!) as { building: string | null } | undefined;
    const userBuilding = user?.building;

    if (notification.building && notification.building !== userBuilding) {
      res.status(403).json({ error: '无权查看该通知' });
      return;
    }

    const readRecord = db.prepare(
      'SELECT * FROM notification_reads WHERE notification_id = ? AND user_id = ?'
    ).get(req.params.id, req.userId!) as Record<string, unknown> | undefined;

    res.json({
      notification: {
        ...notification,
        is_read: !!readRecord,
        read_at: readRecord?.read_at || null,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '获取通知详情失败';
    res.status(500).json({ error: message });
  }
});

// POST /api/notifications/:id/read - 标记通知为已读
router.post('/:id/read', (req: AuthRequest, res: Response) => {
  try {
    const notification = db.prepare('SELECT * FROM notifications WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;

    if (!notification) {
      res.status(404).json({ error: '通知不存在' });
      return;
    }

    const user = db.prepare('SELECT building FROM users WHERE id = ?').get(req.userId!) as { building: string | null } | undefined;
    const userBuilding = user?.building;

    if (notification.building && notification.building !== userBuilding) {
      res.status(403).json({ error: '无权操作该通知' });
      return;
    }

    const existing = db.prepare(
      'SELECT id FROM notification_reads WHERE notification_id = ? AND user_id = ?'
    ).get(req.params.id, req.userId!);

    if (!existing) {
      db.prepare(
        'INSERT INTO notification_reads (notification_id, user_id) VALUES (?, ?)'
      ).run(req.params.id, req.userId!);
    }

    res.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '标记已读失败';
    res.status(500).json({ error: message });
  }
});

export default router;
