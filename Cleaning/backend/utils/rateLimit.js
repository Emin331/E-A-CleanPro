import { hit } from "./store.js";

// Limits how often one visitor (IP address) may call a public form endpoint,
// so nobody can fill every free slot or flood the inbox with a script.
export function rateLimit({ name, max, windowMinutes }) {
    return async (req, res, next) => {
        try {
            const count = await hit(`rl:${name}:${req.ip || "unknown"}`, windowMinutes * 60);
            if (count > max) {
                return res.status(429).json({
                    success: false,
                    message: `Too many requests. Please try again in ${windowMinutes} minutes or call us.`
                });
            }
            next();
        } catch (err) {
            next(err);
        }
    };
}
