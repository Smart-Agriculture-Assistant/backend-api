import * as service from './auth.service.js';

export const register = async (req, res) => {
  const { name, email, password } = req.body;
  res.status(201).json(await service.register({ name, email, password }));
};

export const login = async (req, res) => {
  res.json(await service.login({ email: req.body.email, password: req.body.password }));
};

export const refresh = async (req, res) => {
  res.json(await service.refresh(req.body.refreshToken));
};

export const logout = async (req, res) => {
  await service.logout({ refreshToken: req.body?.refreshToken, userId: req.user?.id });
  res.status(204).end();
};

export const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  await service.changePassword(req.user.id, { currentPassword, newPassword });
  res.status(204).end();
};

export const requestOtp = async (req, res) => {
  await service.requestOtp({ phone: req.body.phone, lang: req.lang });
  res.status(204).end();
};

export const verifyOtp = async (req, res) => {
  res.json(await service.verifyOtp({ phone: req.body.phone, code: req.body.code }));
};

export const google = async (req, res) => {
  res.json(await service.loginWithGoogle({ idToken: req.body.idToken }));
};

export const guest = async (_req, res) => {
  res.status(201).json(await service.createGuest());
};

export const upgradeGuest = async (req, res) => {
  const { email, password, name, phone, code, idToken } = req.body;
  res.json(
    await service.upgradeGuest(req.user.id, { email, password, name, phone, code, idToken }),
  );
};
