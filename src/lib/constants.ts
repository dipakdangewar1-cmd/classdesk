import type { BatchSchedule, DayScheduleSlot, FeePlanPricing } from '../types';

export const SUPER_ADMIN_EMAIL =
  (import.meta.env.VITE_SUPER_ADMIN_EMAIL as string | undefined)?.trim().toLowerCase() ||
  'admin@classdesk.in';

export const REQUIRED_TABLES = [
  'institutes',
  'students',
  'payments',
  'attendance',
  'teachers',
  'batch_schedules',
  'payment_requests',
  'platform_settings',
] as const;

export const STORAGE_BUCKET = 'student-photos';

export const PLAN_PRICES_INR = {
  basic: 499,
  pro: 999,
} as const;

export const DEFAULT_FEE_PLANS: FeePlanPricing = {
  months_1: 1500,
  months_3: 4200,
  months_6: 8000,
};

export const GENERATED_ASSETS = {
  heroClassroom: '/src/assets/images/hero_coaching_classroom_1797831767579.jpg',
  ownerAvatar1: '/src/assets/images/testimonial_owner_1_1797831766627.jpg',
  ownerAvatar2: '/src/assets/images/testimonial_owner_2_1797831765853.jpg',
  ownerAvatar3: '/src/assets/images/testimonial_owner_3_1797831764919.jpg',
  studentSample: '/src/assets/images/student_avatar_sample_1797831768195.jpg',
  kioskTablet: '/src/assets/images/reception_kiosk_tablet_1797831767662.jpg',
} as const;

export const WEEK_DAYS: DayScheduleSlot['day'][] = [
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
  'Sun',
];

export function createDefaultBatchSchedules(instituteId: string): BatchSchedule[] {
  const now = new Date().toISOString();
  return [
    {
      id: `${instituteId}-batch-board`,
      institute_id: instituteId,
      title: '10th Board Foundation',
      description: 'Concept mastery and weekly mock tests for CBSE & State Board Class 10.',
      created_at: now,
      slots: [
        { day: 'Mon', time: '4:00 PM - 5:30 PM', subject: 'Mathematics', room: 'Room A' },
        { day: 'Tue', time: '4:00 PM - 5:30 PM', subject: 'Physics & Chemistry', room: 'Room A' },
        { day: 'Wed', time: '4:00 PM - 5:30 PM', subject: 'Mathematics', room: 'Room A' },
        { day: 'Thu', time: '4:00 PM - 5:30 PM', subject: 'Biology & English', room: 'Room B' },
        { day: 'Fri', time: '4:00 PM - 5:30 PM', subject: 'Mathematics Revision', room: 'Room A' },
        { day: 'Sat', time: '9:30 AM - 11:30 AM', subject: 'Weekly Board Test', room: 'Hall 1' },
      ],
    },
    {
      id: `${instituteId}-batch-jee`,
      institute_id: instituteId,
      title: 'JEE/NEET Prep',
      description: 'High-intensity problem solving, DPP review, and OMR mock drills.',
      created_at: now,
      slots: [
        { day: 'Mon', time: '6:00 PM - 8:00 PM', subject: 'Physics Mechanics', room: 'Lab 2' },
        { day: 'Tue', time: '6:00 PM - 8:00 PM', subject: 'Organic Chemistry', room: 'Room C' },
        { day: 'Wed', time: '6:00 PM - 8:00 PM', subject: 'Calculus / Biology', room: 'Room C' },
        { day: 'Thu', time: '6:00 PM - 8:00 PM', subject: 'Electrodynamics', room: 'Lab 2' },
        { day: 'Fri', time: '6:00 PM - 8:00 PM', subject: 'Inorganic & Doubt Clinic', room: 'Room C' },
        { day: 'Sat', time: '2:00 PM - 5:00 PM', subject: 'Full Syllabus Mock Exam', room: 'Hall 1' },
      ],
    },
    {
      id: `${instituteId}-batch-english`,
      institute_id: instituteId,
      title: 'Spoken English & Skills',
      description: 'Fluency practice, grammar fundamentals, public speaking, and interview prep.',
      created_at: now,
      slots: [
        { day: 'Mon', time: '10:30 AM - 12:00 PM', subject: 'Grammar & Vocabulary', room: 'Room B' },
        { day: 'Wed', time: '10:30 AM - 12:00 PM', subject: 'Conversation Labs', room: 'Room B' },
        { day: 'Fri', time: '10:30 AM - 12:00 PM', subject: 'Public Speaking', room: 'Room B' },
        { day: 'Sat', time: '11:00 AM - 12:30 PM', subject: 'Group Discussion Clinic', room: 'Room B' },
      ],
    },
  ];
}

export const TESTIMONIALS = [
  {
    name: 'Rajesh Deshmukh',
    role: 'Founder',
    institute: 'Sankalp Science Academy, Pune',
    metric: '94% on-time fee collection',
    avatar: GENERATED_ASSETS.ownerAvatar1,
    quote:
      'Before ClassDesk, my receptionist spent two full evenings every week calling parents about overdue fees. Now one click sends polite WhatsApp reminders and prints a neat receipt. Collections moved from 68% to 94% in two months.',
  },
  {
    name: 'Ananya Nair',
    role: 'Director',
    institute: 'Meridian Tuition Centre, Bengaluru',
    metric: '280+ students managed solo',
    avatar: GENERATED_ASSETS.ownerAvatar2,
    quote:
      'The reception check-in tablet paid for our annual plan in the first week. Students love typing their number to see days remaining, and overdue alerts happen respectfully right at the desk without awkward classroom reminders.',
  },
  {
    name: 'Prof. Vivek Kulkarni',
    role: 'Principal Educator',
    institute: 'VidyaPath Foundation, Nagpur',
    metric: 'Zero register books left',
    avatar: GENERATED_ASSETS.ownerAvatar3,
    quote:
      'Parents constantly ask about attendance and past receipts. Sharing the Student Pass link eliminated endless WhatsApp forwards—every student sees today’s batch timing, green attendance days, and direct teacher call access.',
  },
] as const;

export const FAQ_ITEMS = [
  {
    q: 'Do I need to buy a paid WhatsApp Business API?',
    a: 'No. ClassDesk uses free, direct WhatsApp deep links (wa.me) pre-filled with the student name, institute name, plan, due date, and fee amount. Clicking Remind or Send Receipt opens WhatsApp immediately with zero per-message charges.',
  },
  {
    q: 'How does the passwordless Student Pass login work?',
    a: 'Each institute gets a unique 6-character code (for example, APX9K2). Students simply enter that institute code and their registered 10-digit mobile number—no passwords or OTP fees required—to open their live pass, calendar, schedule, and receipts.',
  },
  {
    q: 'Can each coaching institute keep its data completely private?',
    a: 'Yes. ClassDesk runs on multi-tenant Supabase PostgreSQL with Row Level Security (RLS). Every table filters by institute_id so coaching owners can only view and edit their own students, payments, schedules, and attendance logs.',
  },
  {
    q: 'What happens after my 14-day free trial ends?',
    a: 'Your data stays completely safe. You can upgrade to Basic (₹499/month) or Pro (₹999/month) directly from the Subscription tab using the UPI/Razorpay payment link and click "I Have Paid" for instant verification.',
  },
  {
    q: 'Can I test the app live with a client before importing real students?',
    a: 'Yes. Inside Subscription & Settings, click "Load Demo Data" to populate 15 realistic Indian students, 2 teachers, and 6 months of payment history in one click. When ready to hand over, click "Clear Demo Data" to wipe only demo records cleanly.',
  },
  {
    q: 'Does ClassDesk work on mobile phones and reception tablets?',
    a: 'Yes. ClassDesk is a responsive Progressive Web App (PWA). Tap "Install App" in the header to add it directly to an Android home screen, iPhone, or reception iPad so the Check-in Desk launches full-screen like a native app.',
  },
] as const;
