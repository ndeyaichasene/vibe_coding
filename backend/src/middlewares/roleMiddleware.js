const VALID_ROLES = new Set(["TRESORIERE", "PRESIDENTE", "MEMBRE"]);

const DEFAULT_USERS = {
  TRESORIERE: "Mariama Sow",
  PRESIDENTE: "Aminata Fall",
  MEMBRE: "Awa Diallo",
};

export function extractSimulatedUser(req, res, next) {
  const roleHeader = (req.headers["x-user-role"] || "MEMBRE").toString().toUpperCase();
  const role = VALID_ROLES.has(roleHeader) ? roleHeader : "MEMBRE";
  const nom = (req.headers["x-user-name"] || DEFAULT_USERS[role]).toString().trim();

  req.user = { role, nom };
  next();
}

export function requireRole(allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: "Accès interdit : votre rôle ne permet pas cette action.",
      });
    }
    next();
  };
}
