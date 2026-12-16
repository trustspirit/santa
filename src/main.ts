import './styles/app.css';
import { startApp } from './app/app';
import { openBookingSheet } from './ui/bookingSheet';
import { openMySheet } from './ui/mySheet';

startApp(document.getElementById('app')!, {
  openBooking: openBookingSheet,
  openMine: openMySheet,
});
