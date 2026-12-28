import './styles/base.css';
import './styles/controls.css';
import './styles/embed.css';
import { AppController } from './app/AppController.js';

const app = new AppController();
// Development-only inspection; never included in a normal production build.
if (import.meta.env.DEV || import.meta.env.MODE === 'test') window.__NEON__ = app;
