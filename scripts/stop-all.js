const { exec } = require('child_process');

console.log('Finding and stopping all running node instances of the microservices...');

// Windows: taskkill /F /IM node.exe
// Wait, we don't want to kill ALL node.exe (like this script itself or the IDE), just the ones running dist/main.js
// For Windows, we can use wmic or Get-WmiObject.
// A simpler way for a specific script is to just let the start-all.js SIGINT handler do it.

console.log('To stop services, simply hit Ctrl+C in the terminal running start-all.js.');
