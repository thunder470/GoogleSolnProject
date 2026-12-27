require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const connectDB = require("../config/db");
const NGO = require("../models/NGO");
const Opportunity = require("../models/Opportunity");
const User = require("../models/User");

const SEED_NGOS = [
  {
    name: "Seva Food Foundation",
    description: "Distributes freshly cooked meals and dry ration kits to underserved urban communities.",
    contact: { email: "ops@sevafood.org", phone: "9810012345", website: "https://example.org/seva-food" },
    location: { type: "Point", coordinates: [77.209, 28.6139], address: "Connaught Place, New Delhi", city: "New Delhi", state: "Delhi", country: "India" },
    categories: ["food"],
    verification: { isVerified: true }
  },
  {
    name: "Asha Learning Trust",
    description: "Runs weekend tutoring, book drives, and digital literacy camps for school children.",
    contact: { email: "hello@ashalearning.org", phone: "9845012345", website: "https://example.org/asha-learning" },
    location: { type: "Point", coordinates: [77.5946, 12.9716], address: "Indiranagar, Bengaluru", city: "Bengaluru", state: "Karnataka", country: "India" },
    categories: ["education"],
    verification: { isVerified: true }
  },
  {
    name: "ReliefCare Medical Corps",
    description: "Deploys mobile medical camps, blood donation drives, and emergency first-aid response.",
    contact: { email: "dispatch@reliefcare.org", phone: "9820012345", website: "https://example.org/reliefcare" },
    location: { type: "Point", coordinates: [72.8777, 19.076], address: "Dadar East, Mumbai", city: "Mumbai", state: "Maharashtra", country: "India" },
    categories: ["medical", "disaster"],
    verification: { isVerified: true }
  },
  {
    name: "GreenCoast Collective",
    description: "Coordinates urban river cleanups, tree plantations, and waste-segregation awareness.",
    contact: { email: "team@greencoast.org", phone: "9840012345", website: "https://example.org/greencoast" },
    location: { type: "Point", coordinates: [80.2707, 13.0827], address: "Marina Beach, Chennai", city: "Chennai", state: "Tamil Nadu", country: "India" },
    categories: ["environment", "water"],
    verification: { isVerified: true }
  }
];

function buildOpportunities(ngoByName) {
  const daysFromNow = (d) => new Date(Date.now() + d * 24 * 60 * 60 * 1000);

  return [
    {
      title: "Emergency Flood Relief & Supply Distribution",
      description: "Urgent volunteers needed to sort and distribute clean drinking water, dry rations, and hygiene kits to families relocated to temporary relief camps after heavy monsoon flooding.",
      category: "disaster",
      urgency: "high",
      sourceType: "ngo",
      sourceDetails: { name: "ReliefCare Medical Corps", externalId: "seed-flood-relief-01" },
      location: { type: "Point", coordinates: [72.8777, 19.076], address: "Dadar Community Center, Mumbai", city: "Mumbai", state: "Maharashtra", country: "India" },
      contact: { name: "Ananya Deshmukh", email: "dispatch@reliefcare.org", phone: "9820012345" },
      requirements: { peopleNeeded: 15, skillsRequired: ["Logistics", "First Aid"], resourcesNeeded: ["Raincoat", "Torch", "Sturdy Footwear"] },
      impact: { peopleAffected: 450, severityScore: 92 },
      schedule: { startTime: daysFromNow(1), endTime: daysFromNow(2), isFlexible: false },
      duration: "6 hours shift",
      status: "open",
      tags: ["disaster", "urgent", "relief", "water"],
      ngoId: ngoByName["ReliefCare Medical Corps"]?._id
    },
    {
      title: "Weekend Community Kitchen Meal Prep",
      description: "Help prepare, pack, and distribute 600 nutritious midday meals for daily-wage workers and elderly residents near central transit hubs.",
      category: "food",
      urgency: "high",
      sourceType: "ngo",
      sourceDetails: { name: "Seva Food Foundation", externalId: "seed-food-kitchen-02" },
      location: { type: "Point", coordinates: [77.209, 28.6139], address: "Connaught Place, New Delhi", city: "New Delhi", state: "Delhi", country: "India" },
      contact: { name: "Rohan Verma", email: "ops@sevafood.org", phone: "9810012345" },
      requirements: { peopleNeeded: 12, skillsRequired: ["Food Distribution", "Logistics"], resourcesNeeded: ["Apron", "Water Bottle"] },
      impact: { peopleAffected: 600, severityScore: 78 },
      schedule: { startTime: daysFromNow(2), endTime: daysFromNow(2), isFlexible: false },
      duration: "4 hours",
      status: "open",
      tags: ["food", "meals", "community"],
      ngoId: ngoByName["Seva Food Foundation"]?._id
    },
    {
      title: "Blood Donation & Free Health Checkup Camp",
      description: "Support doctors and nurses with donor registration, vitals triage, and post-donation refreshment management at our quarterly community health camp.",
      category: "medical",
      urgency: "high",
      sourceType: "ngo",
      sourceDetails: { name: "ReliefCare Medical Corps", externalId: "seed-medical-camp-03" },
      location: { type: "Point", coordinates: [78.4867, 17.385], address: "Banjara Hills Clinic, Hyderabad", city: "Hyderabad", state: "Telangana", country: "India" },
      contact: { name: "Dr. Meera Nair", email: "dispatch@reliefcare.org", phone: "9820012345" },
      requirements: { peopleNeeded: 10, skillsRequired: ["Medical", "Counseling"], resourcesNeeded: ["ID Card", "Mask"] },
      impact: { peopleAffected: 250, severityScore: 84 },
      schedule: { startTime: daysFromNow(3), endTime: daysFromNow(3), isFlexible: false },
      duration: "5 hours",
      status: "open",
      tags: ["medical", "blood", "healthcare"],
      ngoId: ngoByName["ReliefCare Medical Corps"]?._id
    },
    {
      title: "After-School Math & Reading Mentorship",
      description: "Volunteer tutors are needed to guide Grade 4–8 students with homework, foundational English reading, and science projects twice a week.",
      category: "education",
      urgency: "medium",
      sourceType: "ngo",
      sourceDetails: { name: "Asha Learning Trust", externalId: "seed-edu-mentor-04" },
      location: { type: "Point", coordinates: [77.5946, 12.9716], address: "Indiranagar Learning Hub, Bengaluru", city: "Bengaluru", state: "Karnataka", country: "India" },
      contact: { name: "Priya Menon", email: "hello@ashalearning.org", phone: "9845012345" },
      requirements: { peopleNeeded: 8, skillsRequired: ["Teaching", "Counseling"], resourcesNeeded: ["Notebooks", "Stationery"] },
      impact: { peopleAffected: 120, severityScore: 55 },
      schedule: { startTime: daysFromNow(4), endTime: daysFromNow(14), isFlexible: true },
      duration: "2 hours/session",
      status: "open",
      tags: ["education", "teaching", "youth"],
      ngoId: ngoByName["Asha Learning Trust"]?._id
    },
    {
      title: "Coastal Cleanup & Plastic Segregation Drive",
      description: "Join fellow volunteers for a morning shoreline cleanup. Gloves, reusable sacks, and refreshments are provided. All collected waste is sent to certified recyclers.",
      category: "environment",
      urgency: "low",
      sourceType: "ngo",
      sourceDetails: { name: "GreenCoast Collective", externalId: "seed-env-cleanup-05" },
      location: { type: "Point", coordinates: [80.2707, 13.0827], address: "Marina Beach Promenade, Chennai", city: "Chennai", state: "Tamil Nadu", country: "India" },
      contact: { name: "Karthik Iyer", email: "team@greencoast.org", phone: "9840012345" },
      requirements: { peopleNeeded: 25, skillsRequired: ["Logistics", "Photography"], resourcesNeeded: ["Hat", "Sunscreen", "Reusable Bottle"] },
      impact: { peopleAffected: 500, severityScore: 40 },
      schedule: { startTime: daysFromNow(5), endTime: daysFromNow(5), isFlexible: false },
      duration: "3 hours",
      status: "open",
      tags: ["environment", "cleanup", "recycling"],
      ngoId: ngoByName["GreenCoast Collective"]?._id
    },
    {
      title: "Winter Blanket & Night Shelter Outreach",
      description: "Evening volunteer teams needed to distribute woollen blankets, warm tea, and shelter location flyers across bus stations and railway overpasses.",
      category: "shelter",
      urgency: "high",
      sourceType: "user",
      sourceDetails: { name: "Community Report", externalId: "seed-shelter-06" },
      location: { type: "Point", coordinates: [75.7873, 26.9124], address: "Sindhi Camp Bus Stand, Jaipur", city: "Jaipur", state: "Rajasthan", country: "India" },
      contact: { name: "Vikram Rathore", email: "jaipur.aid@example.org", phone: "9829012345" },
      requirements: { peopleNeeded: 10, skillsRequired: ["Logistics", "Translation"], resourcesNeeded: ["Warm Jacket", "Flashlight"] },
      impact: { peopleAffected: 180, severityScore: 80 },
      schedule: { startTime: daysFromNow(1), isFlexible: true },
      duration: "3 hours",
      status: "open",
      tags: ["shelter", "blankets", "urgent"]
    },
    {
      title: "Clean Drinking Water Tanker Coordination",
      description: "Help coordinate scheduled water-tanker stops, maintain distribution logs, and share water-purification tablets with residents facing pipeline outages.",
      category: "water",
      urgency: "medium",
      sourceType: "ngo",
      sourceDetails: { name: "GreenCoast Collective", externalId: "seed-water-07" },
      location: { type: "Point", coordinates: [73.8567, 18.5204], address: "Kothrud Ward 14, Pune", city: "Pune", state: "Maharashtra", country: "India" },
      contact: { name: "Sneha Kulkarni", email: "team@greencoast.org", phone: "9840012345" },
      requirements: { peopleNeeded: 6, skillsRequired: ["Logistics", "IT Support"], resourcesNeeded: ["Smartphone for tracking"] },
      impact: { peopleAffected: 320, severityScore: 68 },
      schedule: { startTime: daysFromNow(2), isFlexible: true },
      duration: "4 hours",
      status: "open",
      tags: ["water", "sanitation", "community"],
      ngoId: ngoByName["GreenCoast Collective"]?._id
    },
    {
      title: "Digital Literacy Workshop for Senior Citizens",
      description: "Teach seniors safe smartphone usage, UPI fraud awareness, online medical appointments, and video calling with family members.",
      category: "education",
      urgency: "low",
      sourceType: "ngo",
      sourceDetails: { name: "Asha Learning Trust", externalId: "seed-digital-08" },
      location: { type: "Point", coordinates: [88.3639, 22.5726], address: "Salt Lake Sector V, Kolkata", city: "Kolkata", state: "West Bengal", country: "India" },
      contact: { name: "Arjun Bose", email: "hello@ashalearning.org", phone: "9845012345" },
      requirements: { peopleNeeded: 8, skillsRequired: ["IT Support", "Teaching"], resourcesNeeded: ["Tablet or Laptop (optional)"] },
      impact: { peopleAffected: 60, severityScore: 32 },
      schedule: { startTime: daysFromNow(6), isFlexible: true },
      duration: "2.5 hours",
      status: "open",
      tags: ["education", "elderly", "digital"],
      ngoId: ngoByName["Asha Learning Trust"]?._id
    },
    {
      title: "Dry Ration Packing for Low-Income Families",
      description: "Pack rice, lentils, cooking oil, and spices into weekly family ration kits for distribution across three urban settlements.",
      category: "food",
      urgency: "medium",
      sourceType: "ngo",
      sourceDetails: { name: "Seva Food Foundation", externalId: "seed-ration-09" },
      location: { type: "Point", coordinates: [72.5714, 23.0225], address: "Navrangpura Warehouse, Ahmedabad", city: "Ahmedabad", state: "Gujarat", country: "India" },
      contact: { name: "Neha Shah", email: "ops@sevafood.org", phone: "9810012345" },
      requirements: { peopleNeeded: 14, skillsRequired: ["Food Distribution", "Logistics"], resourcesNeeded: ["Closed-toe shoes"] },
      impact: { peopleAffected: 280, severityScore: 60 },
      schedule: { startTime: daysFromNow(3), isFlexible: false },
      duration: "3 hours",
      status: "open",
      tags: ["food", "ration", "packing"],
      ngoId: ngoByName["Seva Food Foundation"]?._id
    },
    {
      title: "Community Fundraising & Storytelling Support",
      description: "Help document ongoing relief programs, capture ethical photography, and manage donor update emails for upcoming monsoon preparedness campaigns.",
      category: "general",
      urgency: "low",
      sourceType: "user",
      sourceDetails: { name: "Community Report", externalId: "seed-fundraising-10" },
      location: { type: "Point", coordinates: [77.5946, 12.9716], address: "Koramangala (Hybrid/Remote), Bengaluru", city: "Bengaluru", state: "Karnataka", country: "India" },
      contact: { name: "Aditi Rao", email: "stories@example.org" },
      requirements: { peopleNeeded: 5, skillsRequired: ["Photography", "Fundraising"], resourcesNeeded: ["Laptop or Camera"] },
      impact: { peopleAffected: 150, severityScore: 30 },
      schedule: { startTime: daysFromNow(7), isFlexible: true },
      duration: "Flexible (4 hrs/week)",
      status: "open",
      tags: ["general", "remote", "fundraising"]
    }
  ];
}

async function seed() {
  await connectDB();

  const ngoByName = {};
  for (const data of SEED_NGOS) {
    const ngo = await NGO.findOneAndUpdate(
      { name: data.name },
      { $set: data },
      { upsert: true, new: true }
    );
    ngoByName[ngo.name] = ngo;
  }

  let created = 0;
  let updated = 0;
  for (const opp of buildOpportunities(ngoByName)) {
    const existing = await Opportunity.findOne({
      "sourceDetails.externalId": opp.sourceDetails.externalId
    });
    if (existing) {
      await Opportunity.updateOne({ _id: existing._id }, { $set: opp });
      updated += 1;
    } else {
      await Opportunity.create(opp);
      created += 1;
    }
  }

  if (process.argv.includes("--with-demo-user")) {
    const demoEmail = "volunteer@smartaid.demo";
    const existingUser = await User.findOne({ email: demoEmail });
    if (!existingUser) {
      const password = await bcrypt.hash("Demo1234!", 12);
      await User.create({
        name: "Asha Volunteer",
        email: demoEmail,
        password,
        isVerified: true,
        isProfileComplete: true,
        profileCompleted: true,
        skills: ["Medical", "Logistics", "Food Distribution"],
        interests: ["Disaster Relief", "Healthcare", "Education"],
        availability: "Weekends",
        location: { address: "Mumbai, Maharashtra" },
        stats: { peopleHelped: 18, hoursContributed: 12, tasksCompleted: 4 }
      });
      console.log(`Seeded demo user: ${demoEmail} / Demo1234!`);
    }
  }

  console.log(`Seed complete: ${SEED_NGOS.length} NGOs, ${created} opportunities created, ${updated} updated.`);
  await mongoose.connection.close(false);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
