import cron from 'node-cron';
import Assignment from '../models/Assignment.js';
import Group from '../models/Group.js';
import User from '../models/User.js';
import { sendFCMNotification } from '../lib/fcm.js';

const getTomorrow = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(0, 0, 0, 0);
  const end = new Date(d);
  end.setHours(23, 59, 59, 999);
  return { start: d, end };
};

export const startCronJobs = () => {
  // Run every day at 9 PM (IST = UTC+5:30, so 21:00 IST = 15:30 UTC)
  cron.schedule('30 15 * * *', async () => {
    console.log('⏰ Running night-before notification cron...');
    try {
      const { start, end } = getTomorrow();

      // Find all assignments due tomorrow
      const assignments = await Assignment.find({
        dueDate: { $gte: start, $lte: end },
      });

      for (const assignment of assignments) {
        const group = await Group.findById(assignment.groupId);
        if (!group) continue;

        // Find members who haven't checked off
        const checkedOffUids = new Set(assignment.checkoffs.map(c => c.uid));
        const uncheckedMembers = group.members.filter(m => !checkedOffUids.has(m.uid));

        if (!uncheckedMembers.length) continue;

        // Get FCM tokens
        const users = await User.find({
          firebaseUid: { $in: uncheckedMembers.map(m => m.uid) },
          fcmToken: { $ne: '' },
        });

        const tokens = users.map(u => u.fcmToken).filter(Boolean);

        if (tokens.length > 0) {
          await sendFCMNotification(
            tokens,
            '📚 Assignment due tomorrow!',
            `"${assignment.title}" is due tomorrow in ${group.name}. Don't forget!`,
            { groupId: assignment.groupId.toString(), assignmentId: assignment._id.toString() }
          );
        }

        console.log(`  ✅ Notified ${tokens.length} users for "${assignment.title}"`);
      }

      console.log('⏰ Night-before cron complete.');
    } catch (err) {
      console.error('Cron error:', err.message);
    }
  }, { timezone: 'Asia/Kolkata' });
};
