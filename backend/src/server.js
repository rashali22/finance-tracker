import { app } from './app.js';
import { config } from './config/env.js';

if (!config.jwtSecret) {
  throw new Error('JWT_SECRET is missing. Add it to backend/.env');
}

app.listen(config.port, (error) => {
  if (error) throw error;
  console.log(`API running on http://localhost:${config.port}`);
});
