import './styles/app.css';
import { startApp } from './app/app';

startApp(document.getElementById('app')!, {
  openBooking: () => {},
  openMine: () => {},
});
