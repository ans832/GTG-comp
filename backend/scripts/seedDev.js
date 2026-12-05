/**
 * Optional development seed script (adds sample workers, holidays, and parties).
 * Never run in production.
 */
const bcrypt = require('bcryptjs');
const env = require('../src/config/env');
const { connectDB, disconnectDB } = require('../src/config/db');
const Worker = require('../src/models/Worker');
const Party = require('../src/models/Party');
const Holiday = require('../src/models/Holiday');
const { toISTDateString } = require('../src/utils/timezone');

async function seedDev() {
  if (env.NODE_ENV === 'production') {
    console.error('Refusing to run dev seed in production!');
    process.exit(1);
  }

  try {
    await connectDB();

    const workerPasswordHash = await bcrypt.hash('Worker@123', 12);
    const sampleWorkers = [
      {
        employeeCode: 'EMP001',
        name: 'Ramesh Kumar',
        phone: '9876543210',
        joiningDate: '2026-01-15',
        username: 'ramesh',
        passwordHash: workerPasswordHash,
        monthlyBaseSalaryPaise: 1800000,
        salaryType: 'FIXED_MONTHLY',
        standardDailyHours: 8,
        overtimeHourlyRatePaise: 12000,
        mondayHourlyRatePaise: 15000,
        holidayHourlyRatePaise: 18000,
      },
      {
        employeeCode: 'EMP002',
        name: 'Suresh Yadav',
        phone: '9876543211',
        joiningDate: '2026-02-01',
        username: 'suresh',
        passwordHash: workerPasswordHash,
        monthlyBaseSalaryPaise: 1500000,
        salaryType: 'ATTENDANCE_BASED',
        standardDailyHours: 8,
        overtimeHourlyRatePaise: 10000,
        mondayHourlyRatePaise: 13000,
        holidayHourlyRatePaise: 15000,
      },
    ];

    for (const w of sampleWorkers) {
      const exists = await Worker.findOne({ username: w.username }).lean();
      if (!exists) {
        await Worker.create(w);
        console.log(`Seeded worker: ${w.name} (${w.username} / Worker@123)`);
      }
    }

    const today = toISTDateString(new Date());
    const year = today.slice(0, 4);
    const sampleHoliday = {
      date: `${year}-08-15`,
      month: `${year}-08`,
      name: 'Independence Day',
      isPaid: true,
      notes: 'National Holiday',
    };
    const holExists = await Holiday.findOne({ date: sampleHoliday.date }).lean();
    if (!holExists) {
      await Holiday.create(sampleHoliday);
      console.log(`Seeded holiday: ${sampleHoliday.name}`);
    }

    const partyExists = await Party.findOne({ name: 'Mahavir Enterprises' }).lean();
    if (!partyExists) {
      await Party.create({
        name: 'Mahavir Enterprises',
        contactPerson: 'Anil Sharma',
        phone: '9820012345',
        address: 'Industrial Area Phase 2',
        openingBalancePaise: 500000,
        outstandingBalancePaise: 500000,
      });
      console.log('Seeded sample party: Mahavir Enterprises');
    }
  } catch (err) {
    console.error('Dev seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

seedDev();
