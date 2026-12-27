const authService = require("../services/authService");
const asyncHandler = require("../middleware/asyncHandler");

exports.signup = asyncHandler(async (req, res) => {
  const { email, password, name } = req.body || {};
  const result = await authService.signup(email, password, name);
  res.status(201).json(result);
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  const result = await authService.login(email, password);
  res.status(200).json(result);
});
