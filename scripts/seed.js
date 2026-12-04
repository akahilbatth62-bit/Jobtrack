// Fill the database with realistic sample data:  npm run seed
// WARNING: this deletes every existing application first.
const repo = require('../src/db/applicationRepository');
const { getDb, closeDb } = require('../src/db/database');
const { today, addDays } = require('../src/utils/dates');

// Dates are relative to TODAY (e.g. -12 = twelve days ago), so the dashboard
// always shows meaningful upcoming and overdue follow-ups, whenever you run this.
const t = today();
const day = (offset) => (offset === null ? null : addDays(t, offset));

const samples = [
  { company: 'Shopify', role: 'Junior Full-Stack Developer', location: 'Remote (Canada)', jobLink: 'https://www.shopify.com/careers', applied: -21, status: 'Interview', salaryMin: 70000, salaryMax: 85000, contactName: 'Priya Sharma', notes: 'Technical interview booked. Review React hooks and SQL joins.', followUp: 2 },
  { company: 'Wealthsimple', role: 'QA Automation Engineer', location: 'Toronto, ON', jobLink: 'https://www.wealthsimple.com/en-ca/careers', applied: -14, status: 'Applied', salaryMin: 65000, salaryMax: 80000, contactName: null, notes: 'Applied through the careers page. Mentions Playwright and Jest.', followUp: -2 },
  { company: 'Stripe', role: 'Software Engineer, New Grad', location: 'Remote', jobLink: 'https://stripe.com/jobs', applied: -30, status: 'Rejected', salaryMin: 90000, salaryMax: 120000, contactName: null, notes: 'Rejected after online assessment. Practise timed algorithm problems.', followUp: null },
  { company: 'Atlassian', role: 'Graduate Developer', location: 'Remote', jobLink: 'https://www.atlassian.com/company/careers', applied: -9, status: 'Applied', salaryMin: 75000, salaryMax: 90000, contactName: 'Tom Becker', notes: 'Referral from a former classmate.', followUp: 5 },
  { company: 'Hootsuite', role: 'Junior Web Developer', location: 'Vancouver, BC', jobLink: 'https://www.hootsuite.com/about/careers', applied: -40, status: 'Offer', salaryMin: 68000, salaryMax: 72000, contactName: 'Maria Lopez', notes: 'Verbal offer received! Written offer expected this week.', followUp: 1 },
  { company: 'Lightspeed', role: 'Software Developer in Test', location: 'Montréal, QC', jobLink: 'https://www.lightspeedhq.com/careers/', applied: -6, status: 'Applied', salaryMin: 62000, salaryMax: 75000, contactName: null, notes: null, followUp: 8 },
  { company: 'GitLab', role: 'Associate Backend Engineer', location: 'Remote', jobLink: 'https://about.gitlab.com/jobs/', applied: null, status: 'Wishlist', salaryMin: 80000, salaryMax: 100000, contactName: null, notes: 'Tailor resume to Ruby/Go before applying.', followUp: 3 },
  { company: 'Benevity', role: 'Junior Software Engineer', location: 'Calgary, AB', jobLink: 'https://benevity.com/careers', applied: -18, status: 'Interview', salaryMin: 65000, salaryMax: 78000, contactName: 'Daniel Kim', notes: 'Phone screen went well. Waiting on take-home assignment.', followUp: -1 },
  { company: 'Clio', role: 'QA Analyst', location: 'Burnaby, BC', jobLink: 'https://www.clio.com/about/careers/', applied: -25, status: 'Rejected', salaryMin: 58000, salaryMax: 68000, contactName: null, notes: 'Position filled internally.', followUp: null },
  { company: 'Mozilla', role: 'Web Developer Intern', location: 'Remote', jobLink: 'https://www.mozilla.org/en-US/careers/', applied: -3, status: 'Applied', salaryMin: null, salaryMax: null, contactName: null, notes: 'Internship, 8 months.', followUp: 11 },
  { company: 'Ecobee', role: 'Full-Stack Developer I', location: 'Toronto, ON', jobLink: 'https://www.ecobee.com/en-ca/careers/', applied: -11, status: 'Interview', salaryMin: 72000, salaryMax: 82000, contactName: 'Sarah Nguyen', notes: 'Second round: system design light + pair programming.', followUp: 6 },
  { company: 'Duolingo', role: 'Junior QA Engineer', location: 'Remote', jobLink: 'https://careers.duolingo.com/', applied: null, status: 'Wishlist', salaryMin: null, salaryMax: null, contactName: null, notes: 'Opening expected next month.', followUp: null },
  { company: 'Telus Digital', role: 'Associate Developer', location: 'Vancouver, BC', jobLink: 'https://www.telus.com/en/about/careers', applied: -35, status: 'Applied', salaryMin: 60000, salaryMax: 70000, contactName: null, notes: 'No reply yet — send a polite follow-up email.', followUp: -7 },
  { company: 'Kinaxis', role: 'Software Developer, Co-op to Full-time', location: 'Ottawa, ON', jobLink: 'https://www.kinaxis.com/en/careers', applied: -16, status: 'Rejected', salaryMin: 63000, salaryMax: 70000, contactName: 'Alex Martin', notes: 'Feedback: strong testing knowledge, needs more backend experience.', followUp: null },
  { company: 'FreshBooks', role: 'Junior Software Engineer', location: 'Toronto, ON (Hybrid)', jobLink: 'https://www.freshbooks.com/careers', applied: -1, status: 'Applied', salaryMin: 66000, salaryMax: 76000, contactName: null, notes: 'Cover letter mentioned the JobTrack project.', followUp: 7 },
];

function seed() {
  getDb();

  // A transaction makes the whole seed all-or-nothing, and is much faster
  // than 15 separate writes because SQLite only syncs to disk once.
  const run = getDb().transaction(() => {
    repo.removeAll();
    for (const s of samples) {
      repo.create({
        company: s.company,
        role: s.role,
        location: s.location,
        jobLink: s.jobLink,
        dateApplied: day(s.applied),
        status: s.status,
        salaryMin: s.salaryMin,
        salaryMax: s.salaryMax,
        contactName: s.contactName,
        notes: s.notes,
        followUpDate: day(s.followUp),
      });
    }
  });
  run();

  console.log(`Seeded ${samples.length} sample applications.`);
  closeDb();
}

seed();
