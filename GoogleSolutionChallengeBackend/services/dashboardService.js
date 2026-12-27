const Opportunity = require("../models/Opportunity");

async function getDashboardStats() {
  const [
    totalIssues,
    activeOpportunities,
    highUrgencyCount,
    archivedCount,
    peopleAgg,
    recentActivities
  ] = await Promise.all([
    Opportunity.countDocuments({}),
    Opportunity.countDocuments({ status: { $in: ["open", "ongoing"] } }),
    Opportunity.countDocuments({ status: { $in: ["open", "ongoing"] }, urgency: "high" }),
    Opportunity.countDocuments({ status: "archived" }),
    Opportunity.aggregate([
      {
        $group: {
          _id: null,
          totalPeopleAffected: { $sum: "$impact.peopleAffected" },
          totalPeopleNeeded: { $sum: "$requirements.peopleNeeded" }
        }
      }
    ]),
    Opportunity.find({})
      .sort({ createdAt: -1 })
      .limit(5)
      .select("title category urgency status location.address impact.peopleAffected createdAt")
  ]);

  return {
    totalIssues,
    totalPeopleAffected: peopleAgg[0]?.totalPeopleAffected || 0,
    totalPeopleNeeded: peopleAgg[0]?.totalPeopleNeeded || 0,
    activeOpportunities,
    highUrgencyCount,
    archivedCount,
    recentActivities
  };
}

module.exports = {
  getDashboardStats
};
