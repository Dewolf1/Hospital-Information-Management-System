import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding HIMS database...");

  // Clear existing data in dependency order
  await prisma.auditLog.deleteMany();
  await prisma.discharge.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.billItem.deleteMany();
  await prisma.bill.deleteMany();
  await prisma.admission.deleteMany();
  await prisma.bed.deleteMany();
  await prisma.ward.deleteMany();
  await prisma.consultation.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.doctor.deleteMany();
  await prisma.patient.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash("Password@123", 10);

  // 1. Users (all 5 roles)
  const adminUser = await prisma.user.create({
    data: {
      name: "Dr. Rajesh Sharma",
      email: "admin@hims.demo",
      passwordHash,
      role: "ADMIN",
    },
  });

  await prisma.user.create({
    data: {
      name: "Priya Nair",
      email: "reception@hims.demo",
      passwordHash,
      role: "RECEPTION",
    },
  });

  const doctorUser = await prisma.user.create({
    data: {
      name: "Dr. Ananya Rao",
      email: "doctor@hims.demo",
      passwordHash,
      role: "DOCTOR",
    },
  });

  await prisma.user.create({
    data: {
      name: "Kavita Menon",
      email: "nurse@hims.demo",
      passwordHash,
      role: "NURSE",
    },
  });

  const billingUser = await prisma.user.create({
    data: {
      name: "Arjun Mehta",
      email: "billing@hims.demo",
      passwordHash,
      role: "BILLING",
    },
  });

  // 2. Doctors
  const docAnanya = await prisma.doctor.create({
    data: {
      userId: doctorUser.id,
      name: "Dr. Ananya Rao",
      department: "Cardiology",
      speciality: "Interventional Cardiologist",
      phone: "+91 98765 11001",
      consultationFee: 800,
      availability: "Mon-Sat, 09:00 AM - 04:00 PM",
    },
  });

  const docVikram = await prisma.doctor.create({
    data: {
      name: "Dr. Vikram Patel",
      department: "General Medicine",
      speciality: "Senior Physician",
      phone: "+91 98765 11002",
      consultationFee: 500,
      availability: "Mon-Sat, 10:00 AM - 06:00 PM",
    },
  });

  const docMeera = await prisma.doctor.create({
    data: {
      name: "Dr. Meera Krishnan",
      department: "Orthopedics",
      speciality: "Orthopedic & Joint Replacement",
      phone: "+91 98765 11003",
      consultationFee: 700,
      availability: "Mon-Fri, 09:30 AM - 03:30 PM",
    },
  });

  await prisma.doctor.create({
    data: {
      name: "Dr. Suresh Iyer",
      department: "Pediatrics",
      speciality: "Pediatrician & Neonatologist",
      phone: "+91 98765 11004",
      consultationFee: 600,
      availability: "Mon-Sat, 10:00 AM - 05:00 PM",
    },
  });

  // 3. Wards & Beds
  const generalWard = await prisma.ward.create({
    data: {
      name: "General Ward A",
      type: "GENERAL",
      dailyRate: 1500,
    },
  });

  const semiPrivateWard = await prisma.ward.create({
    data: {
      name: "Semi-Private Wing",
      type: "SEMI_PRIVATE",
      dailyRate: 3000,
    },
  });

  const privateWard = await prisma.ward.create({
    data: {
      name: "Private Suite",
      type: "PRIVATE",
      dailyRate: 5500,
    },
  });

  const icuWard = await prisma.ward.create({
    data: {
      name: "Intensive Care Unit (ICU)",
      type: "ICU",
      dailyRate: 9000,
    },
  });

  const bedGen101 = await prisma.bed.create({
    data: { wardId: generalWard.id, bedNumber: "GEN-101", status: "OCCUPIED" },
  });
  await prisma.bed.create({
    data: { wardId: generalWard.id, bedNumber: "GEN-102", status: "AVAILABLE" },
  });
  await prisma.bed.create({
    data: { wardId: generalWard.id, bedNumber: "GEN-103", status: "AVAILABLE" },
  });
  await prisma.bed.create({
    data: { wardId: generalWard.id, bedNumber: "GEN-104", status: "CLEANING" },
  });

  const bedSem201 = await prisma.bed.create({
    data: { wardId: semiPrivateWard.id, bedNumber: "SEM-201", status: "OCCUPIED" },
  });
  await prisma.bed.create({
    data: { wardId: semiPrivateWard.id, bedNumber: "SEM-202", status: "AVAILABLE" },
  });
  await prisma.bed.create({
    data: { wardId: semiPrivateWard.id, bedNumber: "SEM-203", status: "MAINTENANCE" },
  });

  await prisma.bed.create({
    data: { wardId: privateWard.id, bedNumber: "PVT-301", status: "AVAILABLE" },
  });
  await prisma.bed.create({
    data: { wardId: privateWard.id, bedNumber: "PVT-302", status: "AVAILABLE" },
  });

  await prisma.bed.create({
    data: { wardId: icuWard.id, bedNumber: "ICU-401", status: "AVAILABLE" },
  });
  await prisma.bed.create({
    data: { wardId: icuWard.id, bedNumber: "ICU-402", status: "AVAILABLE" },
  });

  // 4. Demo Patients
  const p1 = await prisma.patient.create({
    data: {
      uhid: "HIMS-2026-0001",
      fullName: "Aarav Kulkarni",
      age: 45,
      dob: "1981-04-12",
      gender: "Male",
      phone: "+91 98201 44501",
      email: "aarav.k@example.com",
      address: "42 MG Road, Indiranagar, Bengaluru",
      bloodGroup: "O+",
      emergencyContactName: "Sneha Kulkarni",
      emergencyContactPhone: "+91 98201 44502",
    },
  });

  const p2 = await prisma.patient.create({
    data: {
      uhid: "HIMS-2026-0002",
      fullName: "Lakshmi Narayanan",
      age: 62,
      dob: "1964-08-23",
      gender: "Female",
      phone: "+91 98450 22109",
      email: "lakshmi.n@example.com",
      address: "18 Anna Nagar, Chennai",
      bloodGroup: "A+",
      emergencyContactName: "Karthik Narayanan",
      emergencyContactPhone: "+91 98450 22110",
    },
  });

  const p3 = await prisma.patient.create({
    data: {
      uhid: "HIMS-2026-0003",
      fullName: "Rohan Deshmukh",
      age: 31,
      dob: "1995-01-15",
      gender: "Male",
      phone: "+91 97654 33210",
      address: "7 Koregaon Park, Pune",
      bloodGroup: "B+",
      emergencyContactName: "Meera Deshmukh",
      emergencyContactPhone: "+91 97654 33211",
    },
  });

  const p4 = await prisma.patient.create({
    data: {
      uhid: "HIMS-2026-0004",
      fullName: "Fatima Begum",
      age: 54,
      dob: "1972-11-05",
      gender: "Female",
      phone: "+91 99123 77880",
      address: "12 Banjara Hills, Hyderabad",
      bloodGroup: "AB+",
      emergencyContactName: "Imran Ali",
      emergencyContactPhone: "+91 99123 77881",
    },
  });

  // 5. Appointments (today)
  const today = new Date();
  const makeTodayTime = (hours: number, minutes: number) => {
    const d = new Date(today);
    d.setHours(hours, minutes, 0, 0);
    return d;
  };

  const appt1 = await prisma.appointment.create({
    data: {
      patientId: p1.id,
      doctorId: docAnanya.id,
      department: "Cardiology",
      dateTime: makeTodayTime(9, 30),
      slot: "09:30 AM",
      reason: "Chest tightness and elevated blood pressure",
      status: "COMPLETED",
    },
  });

  await prisma.appointment.create({
    data: {
      patientId: p2.id,
      doctorId: docAnanya.id,
      department: "Cardiology",
      dateTime: makeTodayTime(11, 0),
      slot: "11:00 AM",
      reason: "Routine cardiac follow-up & ECG review",
      status: "CHECKED_IN",
    },
  });

  await prisma.appointment.create({
    data: {
      patientId: p3.id,
      doctorId: docVikram.id,
      department: "General Medicine",
      dateTime: makeTodayTime(14, 0),
      slot: "02:00 PM",
      reason: "Persistent fever and fatigue for 3 days",
      status: "CONFIRMED",
    },
  });

  await prisma.appointment.create({
    data: {
      patientId: p4.id,
      doctorId: docMeera.id,
      department: "Orthopedics",
      dateTime: makeTodayTime(15, 30),
      slot: "03:30 PM",
      reason: "Right knee pain and swelling",
      status: "BOOKED",
    },
  });

  // 6. Consultation for appt1
  await prisma.consultation.create({
    data: {
      appointmentId: appt1.id,
      patientId: p1.id,
      doctorId: docAnanya.id,
      symptoms: "Mild chest discomfort on exertion, BP 152/94 mmHg",
      diagnosis: "Hypertension Stage 2 - Requires observation",
      notes: "ECG normal sinus rhythm. Troponin negative. Advised inpatient observation for 24 hours.",
      advice: "Low-sodium diet, avoid strenuous activity, monitor BP every 4 hours.",
      prescription: JSON.stringify([
        {
          medicine: "Amlodipine 5mg",
          dosage: "1 Tablet",
          frequency: "Once daily",
          duration: "30 days",
        },
        {
          medicine: "Atorvastatin 10mg",
          dosage: "1 Tablet",
          frequency: "At bedtime",
          duration: "30 days",
        },
      ]),
    },
  });

  // 7. Active Admissions
  const adm1 = await prisma.admission.create({
    data: {
      patientId: p1.id,
      doctorId: docAnanya.id,
      bedId: bedGen101.id,
      department: "Cardiology",
      reason: "Hypertension monitoring & cardiac workup",
      status: "ADMITTED",
    },
  });

  const adm2 = await prisma.admission.create({
    data: {
      patientId: p2.id,
      doctorId: docAnanya.id,
      bedId: bedSem201.id,
      department: "Cardiology",
      reason: "Post-angiography observation",
      status: "ADMITTED",
    },
  });

  // 8. Bills & Payments
  const bill1 = await prisma.bill.create({
    data: {
      billNumber: "INV-2026-0001",
      patientId: p1.id,
      admissionId: adm1.id,
      subtotal: 3100,
      discount: 100,
      taxRate: 5,
      taxAmount: 150,
      grandTotal: 3150,
      paidAmount: 1500,
      balance: 1650,
      paymentStatus: "PARTIALLY_PAID",
      items: {
        create: [
          {
            category: "CONSULTATION",
            description: "Cardiology Consultation - Dr. Ananya Rao",
            quantity: 1,
            unitPrice: 800,
            total: 800,
          },
          {
            category: "ROOM_BED",
            description: "General Ward A (GEN-101) - 1 Day",
            quantity: 1,
            unitPrice: 1500,
            total: 1500,
          },
          {
            category: "LAB",
            description: "Lipid Profile & ECG Panel",
            quantity: 1,
            unitPrice: 800,
            total: 800,
          },
        ],
      },
    },
  });

  await prisma.payment.create({
    data: {
      billId: bill1.id,
      amount: 1500,
      mode: "UPI",
      reference: "UPI-20261217-9901",
      recordedById: billingUser.id,
    },
  });

  await prisma.bill.create({
    data: {
      billNumber: "INV-2026-0002",
      patientId: p2.id,
      admissionId: adm2.id,
      subtotal: 4200,
      discount: 0,
      taxRate: 5,
      taxAmount: 210,
      grandTotal: 4410,
      paidAmount: 0,
      balance: 4410,
      paymentStatus: "UNPAID",
      items: {
        create: [
          {
            category: "ROOM_BED",
            description: "Semi-Private Wing (SEM-201) - 1 Day",
            quantity: 1,
            unitPrice: 3000,
            total: 3000,
          },
          {
            category: "PROCEDURE",
            description: "Continuous Cardiac Telemetry",
            quantity: 1,
            unitPrice: 1200,
            total: 1200,
          },
        ],
      },
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: adminUser.id,
      action: "SYSTEM_SEED",
      entity: "System",
      entityId: "seed-v1",
      details: "Initialized HIMS demo database with sample patients, doctors, wards, beds, and billing.",
    },
  });

  console.log("Seed completed successfully.");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

