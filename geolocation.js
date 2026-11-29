import { Geolocation } from '@capacitor/geolocation';
import scriptUrl from './script.js?url';

window.FarmTrackGeolocation = Geolocation;

console.log("FarmTrack Geolocation plugin loaded!");

const script = document.createElement('script');
script.src = scriptUrl;
document.body.appendChild(script);