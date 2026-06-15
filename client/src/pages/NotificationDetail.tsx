import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../App';
import api from '../api';

interface Notification {
  id: number;
  title: string;
  content: string;
  building: string | null;
  type: string;
  admin_id: number;
  admin_name: string;
  created_at: string;
  is_read: boolean;
  read_at: string | null;
}

const typeMap: Record<string, { label: string; color: string; bg: string }> = {
  general: { label: '通用通知', color: '#1890ff', bg: '#e6f7ff' },
  water: { label: '停水通知', color: '#13c2c2', bg: '#e6fffb' },
  electricity: { label: '停电通知', color: '#faad14', bg: '#fffbe6' },
  maintenance: { label: '维修通知', color: '#722ed1', bg: '#f9f0ff' },
  other: { label: '其他通知', color: '#666', bg: '#f5f5f5' },
};

const styles: Record<string, React.CSSProperties> = {
  container: { minHeight: '100vh', background: '#f0f2f5' },
  header: {
    background: '#fff',
    padding: '0 24px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: '56px',
    boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
    position: 'sticky' as const,
    top: 0,
    zIndex: 100,
  },
  logo: { fontSize: '18px', fontWeight: 700, color: '#1890ff', cursor: 'pointer' },
  headerRight: { display: 'flex', alignItems: 'center', gap: '16px' },
  userName: { color: '#333', fontWeight: 500, fontSize: '14px' },
  logoutBtn: {
    background: 'transparent',
    color: '#999',
    border: '1px solid #d9d9d9',
    borderRadius: '6px',
    padding: '6px 16px',
    cursor: 'pointer',
    fontSize: '13px',
  },
  content: { maxWidth: '800px', margin: '0 auto', padding: '24px 16px' },
  backBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    color: '#1890ff',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontSize: '14px',
    padding: '8px 0',
    marginBottom: '16px',
  },
  detailCard: {
    background: '#fff',
    borderRadius: '12px',
    padding: '24px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
  },
  title: {
    fontSize: '20px',
    fontWeight: 700,
    color: '#333',
    marginBottom: '12px',
  },
  meta: {
    display: 'flex',
    gap: '12px',
    alignItems: 'center',
    marginBottom: '20px',
    paddingBottom: '16px',
    borderBottom: '1px solid #f0f0f0',
  },
  typeTag: {
    display: 'inline-block',
    padding: '2px 10px',
    borderRadius: '12px',
    fontSize: '12px',
    fontWeight: 500,
  },
  metaText: {
    fontSize: '13px',
    color: '#999',
  },
  contentText: {
    fontSize: '15px',
    color: '#333',
    lineHeight: '1.8',
    whiteSpace: 'pre-wrap',
  },
  loading: {
    background: '#fff',
    borderRadius: '12px',
    padding: '60px 20px',
    textAlign: 'center' as const,
    color: '#1890ff',
  },
};

export default function NotificationDetail() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [notification, setNotification] = useState<Notification | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNotification();
  }, [id]);

  const fetchNotification = async () => {
    try {
      const res = await api.get(`/notifications/${id}`);
      setNotification(res.data.notification);
      if (!res.data.notification.is_read) {
        await api.post(`/notifications/${id}/read`);
      }
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  };

  const typeInfo = (type: string) => typeMap[type] || typeMap.general;

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={styles.logo} onClick={() => navigate('/')}>宿舍报修</div>
        <div style={styles.headerRight}>
          <span style={styles.userName}>{user?.name} ({user?.building}{user?.room ? ` ${user.room}室` : ''})</span>
          <button style={styles.logoutBtn} onClick={() => { logout(); navigate('/login'); }}>
            退出
          </button>
        </div>
      </div>

      <div style={styles.content}>
        <button style={styles.backBtn} onClick={() => navigate('/')}>
          ← 返回首页
        </button>

        {loading ? (
          <div style={styles.loading}>加载中...</div>
        ) : notification ? (
          <div style={styles.detailCard}>
            <div style={styles.title}>{notification.title}</div>
            <div style={styles.meta}>
              <span
                style={{
                  ...styles.typeTag,
                  color: typeInfo(notification.type).color,
                  background: typeInfo(notification.type).bg,
                }}
              >
                {typeInfo(notification.type).label}
              </span>
              <span style={styles.metaText}>发布人：{notification.admin_name}</span>
              <span style={styles.metaText}>发布时间：{notification.created_at}</span>
              {notification.building && (
                <span style={styles.metaText}>楼栋：{notification.building}</span>
              )}
            </div>
            <div style={styles.contentText}>{notification.content}</div>
          </div>
        ) : (
          <div style={styles.loading}>通知不存在</div>
        )}
      </div>
    </div>
  );
}
