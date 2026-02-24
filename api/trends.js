const googleTrends = require("google-trends-api");

module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  try {
    const keyword = req.query.keyword;
    const geo = req.query.geo || "SE";

    if (!keyword) {
      return res.status(400).json({ error: "Missing keyword" });
    }

    const startTime = new Date();
    startTime.setMonth(startTime.getMonth() - 12);

    const interest = await googleTrends.interestOverTime({
      keyword,
      geo,
      startTime
    });

    const related = await googleTrends.relatedQueries({
      keyword,
      geo,
      startTime
    });

    const interestJson = JSON.parse(interest);
    const relatedJson = JSON.parse(related);

    const timeline =
      interestJson.default.timelineData.map((p) => ({
        date: p.formattedTime,
        value: p.value[0]
      })) || [];

    const rising =
      relatedJson.default.rankedList?.[1]?.rankedKeyword?.map((k) => ({
        query: k.query,
        value: k.value
      })) || [];

    res.status(200).json({
      keyword,
      geo,
      timeline,
      rising
    });
  } catch (error) {
    res.status(500).json({
      error: "Failed to fetch trends",
      details: error.message
    });
  }
};