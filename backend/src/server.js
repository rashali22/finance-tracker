import { app } from './app.js';
import { config } from './config/env.js';

app.listen(config.port, (error) => {
  if (error) throw error;
  console.log(`API running on http://localhost:${config.port}`);
});
