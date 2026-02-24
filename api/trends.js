const googleTrends = require("google-trends-api");

function setCors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  // Bra att ha när man felsöker + caching
  res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate");
}

module.exports = async (req, res) => {
  setCors(res);

  // Preflight
  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  try {
    const keyword = (req.query.keyword || "").trim();
    const geo = (req.query.geo || "SE").trim().toUpperCase();

    if (!keyword) {
      return res.status(400).json({ error: "Missing keyword" });
    }

    const startTime = new Date();
    startTime.setMonth(startTime.getMonth() - 12);

    const [interestRaw, relatedRaw] = await Promise.all([
      googleTrends.interestOverTime({ keyword, geo, startTime }),
      googleTrends.relatedQueries({ keyword, geo, startTime })
    ]);

    const interestJson = JSON.parse(interestRaw);
    const relatedJson = JSON.parse(relatedRaw);

    const timeline = (interestJson?.default?.timelineData || []).map((p) => ({
      date: p.formattedTime,
      value: Array.isArray(p.value) ? p.value[0] : p.value
    }));

    const rising =
      relatedJson?.default?.rankedList?.[1]?.rankedKeyword?.map((k) => ({
        query: k.query,
        value: k.value
      })) || [];

    return res.status(200).json({ keyword, geo, timeline, rising });
  } catch (error) {
    // Se till att CORS headers alltid finns även vid error
    setCors(res);
    return res.status(500).json({
      error: "Failed to fetch trends",
      details: error?.message || String(error)
    });
  }
};