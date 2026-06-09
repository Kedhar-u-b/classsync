import { Crown, User } from 'lucide-react';

export default function MembersTab({ group, isAdmin }) {
  if (!group) return null;
  const admin = group.members?.find(m => m.uid === group.adminUid);
  const members = group.members?.filter(m => m.uid !== group.adminUid) || [];

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 style={{ fontWeight: 700, fontSize: '1.1rem' }}>Members</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>{group.members?.length} people in this group</p>
        </div>
      </div>

      {/* Invite info */}
      <div className="card p-4 mb-4" style={{ background: 'rgba(99, 102, 241, 0.08)', borderColor: 'rgba(99, 102, 241, 0.2)' }}>
        <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 8 }}>Share this invite code to add more members:</p>
        <div style={{ fontFamily: 'monospace', fontSize: '1.4rem', letterSpacing: '0.2em', fontWeight: 700, color: 'var(--accent-light)' }}>
          {group.inviteCode}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {admin && (
          <div className="card p-4 flex items-center gap-3" style={{ borderLeft: '3px solid #f59e0b' }}>
            <div className="avatar">{admin.name?.[0]?.toUpperCase()}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600 }}>{admin.name}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{admin.email}</div>
            </div>
            <span className="badge badge-yellow"><Crown size={10} /> Admin</span>
          </div>
        )}
        {members.map(m => (
          <div key={m.uid} className="card p-4 flex items-center gap-3">
            <div className="avatar">{m.name?.[0]?.toUpperCase()}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 500 }}>{m.name}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.email}</div>
            </div>
            <span className="badge badge-purple"><User size={10} /> Member</span>
          </div>
        ))}
      </div>
    </div>
  );
}
