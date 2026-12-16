import './styles/app.css';
import { startApp } from './app/app';
import { openBookingSheet } from './ui/bookingSheet';

startApp(document.getElementById('app')!, {
  openBooking: openBookingSheet,
  openMine: () => {},
});
