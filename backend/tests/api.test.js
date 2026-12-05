import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const request = require('supertest');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const { connectDB, disconnectDB } = require('../src/config/db');
const app = require('../src/app');
const Admin = require('../src/models/Admin');
const Worker = require('../src/models/Worker');
const Attendance = require('../src/models/Attendance');
const Holiday = require('../src/models/Holiday');
const SalaryAdvance = require('../src/models/SalaryAdvance');
const Payroll = require('../src/models/Payroll');
const SalaryPayment = require('../src/models/SalaryPayment');
const Party = require('../src/models/Party');
const GoodsSupply = require('../src/models/GoodsSupply');
const PartyPayment = require('../src/models/PartyPayment');
const AuditLog = require('../src/models/AuditLog');

dotenv.config();

const hasRealAtlasUri =
  Boolean(process.env.MONGODB_URI) && !process.env.MONGODB_URI.includes('placeholder');

describe.skipIf(!hasRealAtlasUri)('Business Management System API Integration', () => {
  let adminAgent;
  let worker1Id;
  let worker2Id;
  let worker1Agent;
  let payrollId;
  let partyId;

  beforeAll(async () => {
    await connectDB(process.env.MONGODB_URI, 'business_management_test');
    await Promise.all([
      Admin.deleteMany({}),
      Worker.deleteMany({}),
      Attendance.deleteMany({}),
      Holiday.deleteMany({}),
      SalaryAdvance.deleteMany({}),
      Payroll.deleteMany({}),
      SalaryPayment.deleteMany({}),
      Party.deleteMany({}),
      GoodsSupply.deleteMany({}),
      PartyPayment.deleteMany({}),
      AuditLog.deleteMany({}),
    ]);

    const passwordHash = await bcrypt.hash('AdminPass@123', 10);
    await Admin.create({
      name: 'Test Admin',
      username: 'testadmin',
      passwordHash,
    });

    adminAgent = request.agent(app);
    const loginRes = await adminAgent
      .post('/api/auth/login')
      .send({ username: 'testadmin', password: 'AdminPass@123', role: 'admin' });
    expect(loginRes.status).toBe(200);
  });

  afterAll(async () => {
    await disconnectDB();
  });

  it('creates workers and enforces worker authorization isolation', async () => {
    const w1Res = await adminAgent.post('/api/workers').send({
      employeeCode: 'T001',
      name: 'Worker One',
      phone: '9999900001',
      joiningDate: '2026-01-01',
      username: 'worker1',
      password: 'WorkerPass@123',
      monthlyBaseSalaryPaise: 3000000,
      salaryType: 'FIXED_MONTHLY',
      standardDailyHours: 8,
      overtimeHourlyRatePaise: 15000,
      mondayHourlyRatePaise: 20000,
      holidayHourlyRatePaise: 25000,
    });
    expect(w1Res.status).toBe(201);
    worker1Id = w1Res.body.data.worker._id;

    const w2Res = await adminAgent.post('/api/workers').send({
      employeeCode: 'T002',
      name: 'Worker Two',
      phone: '9999900002',
      joiningDate: '2026-01-01',
      username: 'worker2',
      password: 'WorkerPass@123',
      monthlyBaseSalaryPaise: 2500000,
      salaryType: 'FIXED_MONTHLY',
      standardDailyHours: 8,
    });
    expect(w2Res.status).toBe(201);
    worker2Id = w2Res.body.data.worker._id;

    worker1Agent = request.agent(app);
    const wLogin = await worker1Agent
      .post('/api/auth/login')
      .send({ username: 'worker1', password: 'WorkerPass@123', role: 'worker' });
    expect(wLogin.status).toBe(200);

    // Worker1 can view own profile, CANNOT view Worker2 profile or admin worker list
    const selfRes = await worker1Agent.get(`/api/workers/${worker1Id}`);
    expect(selfRes.status).toBe(200);

    const otherRes = await worker1Agent.get(`/api/workers/${worker2Id}`);
    expect(otherRes.status).toBe(403);

    const listRes = await worker1Agent.get('/api/workers');
    expect(listRes.status).toBe(403);
  });

  it('prevents duplicate attendance for the same worker and date', async () => {
    const first = await adminAgent.post('/api/attendance').send({
      workerId: worker1Id,
      date: '2026-11-03',
      status: 'PRESENT_FULL',
      actualHours: 10,
    });
    expect(first.status).toBe(201);
    expect(first.body.data.attendance.overtimeHours).toBe(2);

    const duplicate = await adminAgent.post('/api/attendance').send({
      workerId: worker1Id,
      date: '2026-11-03',
      status: 'PRESENT_FULL',
    });
    expect(duplicate.status).toBe(409);
  });

  it('deducts salary advance once and handles partial salary payments & overpayment guard', async () => {
    const advRes = await adminAgent.post('/api/advances').send({
      workerId: worker1Id,
      amountPaise: 500000, // 5,000 INR
      date: '2026-11-05',
      paymentMode: 'CASH',
    });
    expect(advRes.status).toBe(201);

    const payGenRes = await adminAgent.post('/api/payrolls/generate').send({
      workerId: worker1Id,
      month: '2026-11',
      deductAdvances: true,
    });
    expect(payGenRes.status).toBe(201);
    payrollId = payGenRes.body.data.payroll._id;
    expect(payGenRes.body.data.payroll.advancesDeductedPaise).toBe(500000);

    // Partial payment
    const pay1 = await adminAgent.post('/api/salary-payments').send({
      payrollId,
      date: '2026-11-30',
      amountPaise: 1000000,
      method: 'UPI',
    });
    expect(pay1.status).toBe(201);

    // Overpayment without flag should fail
    const overpay = await adminAgent.post('/api/salary-payments').send({
      payrollId,
      date: '2026-11-30',
      amountPaise: 99999999,
      method: 'CASH',
    });
    expect(overpay.status).toBe(400);
  });

  it('calculates party outstanding balance as opening + supplied - paid', async () => {
    const partyRes = await adminAgent.post('/api/parties').send({
      name: 'Shree Traders',
      openingBalancePaise: 100000, // 1,000 INR
    });
    expect(partyRes.status).toBe(201);
    partyId = partyRes.body.data.party._id;

    const supplyRes = await adminAgent.post(`/api/parties/${partyId}/supplies`).send({
      date: '2026-11-10',
      challanNumber: 'CH-101',
      items: [
        { itemName: 'Steel Rod', quantity: 10, unit: 'kg', ratePaise: 5000 }, // 500 INR
        { itemName: 'Bolts', quantity: 5, unit: 'box', ratePaise: 10000 }, // 500 INR
      ],
    });
    expect(supplyRes.status).toBe(201);
    expect(supplyRes.body.data.party.outstandingBalancePaise).toBe(200000); // 1000 + 1000 = 2000 INR

    const paymentRes = await adminAgent.post(`/api/parties/${partyId}/payments`).send({
      date: '2026-11-15',
      amountPaise: 75000, // 750 INR
      method: 'BANK_TRANSFER',
    });
    expect(paymentRes.status).toBe(201);
    expect(paymentRes.body.data.party.outstandingBalancePaise).toBe(125000); // 1250 INR
  });

  it('carries forward unpaid balance and overpayment from previous month to next month', async () => {
    // Worker2 has 25,000 INR (2,500,000 paise) fixed monthly salary.
    // Generate Sep 2026 payroll for Worker2 -> netPayable = 2,500,000 paise
    const sepGen = await adminAgent.post('/api/payrolls/generate').send({
      workerId: worker2Id,
      month: '2026-09',
      deductAdvances: false,
    });
    expect(sepGen.status).toBe(201);
    const sepId = sepGen.body.data.payroll._id;

    // Pay 20,000 INR (2,000,000 paise) -> 5,00,000 paise (5,000 INR) unpaid
    const paySep = await adminAgent.post('/api/salary-payments').send({
      payrollId: sepId,
      date: '2026-09-30',
      amountPaise: 2000000,
      method: 'CASH',
    });
    expect(paySep.status).toBe(201);
    expect(paySep.body.data.payroll.closingBalancePaise).toBe(500000);

    // Generate Oct 2026 -> should add +5,00,000 paise from Sep
    const octGen = await adminAgent.post('/api/payrolls/generate').send({
      workerId: worker2Id,
      month: '2026-10',
      deductAdvances: false,
    });
    expect(octGen.status).toBe(201);
    expect(octGen.body.data.payroll.previousMonthBalancePaise).toBe(500000);
    expect(octGen.body.data.payroll.netPayablePaise).toBe(3000000); // 25,000 + 5,000 = 30,000 INR

    // Overpay Oct 2026 by 2,000 INR (pay 32,000 INR = 3,200,000 paise)
    const payOct = await adminAgent.post('/api/salary-payments').send({
      payrollId: octGen.body.data.payroll._id,
      date: '2026-10-31',
      amountPaise: 3200000,
      method: 'UPI',
      allowOverpayment: true,
    });
    expect(payOct.status).toBe(201);
    expect(payOct.body.data.payroll.closingBalancePaise).toBe(-200000);

    // Generate Nov 2026 -> should subtract 2,00,000 paise (-2,000 INR) from Nov salary
    const novGen = await adminAgent.post('/api/payrolls/generate').send({
      workerId: worker2Id,
      month: '2026-11',
      deductAdvances: false,
    });
    expect(novGen.status).toBe(201);
    expect(novGen.body.data.payroll.previousMonthBalancePaise).toBe(-200000);
    expect(novGen.body.data.payroll.netPayablePaise).toBe(2300000); // 25,000 - 2,000 = 23,000 INR
  });
});
