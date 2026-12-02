const errorHandler = (err, req, res, next) => {
  console.error("[API Error]", err.message);
  const statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
  res.status(statusCode).json({
    message: err.reason || err.shortMessage || err.message || "Internal Server Error"
  });
};

module.exports = { errorHandler };
