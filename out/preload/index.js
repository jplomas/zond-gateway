"use strict";
const electron = require("electron");
const API = {
  sayHelloFromBridge: () => console.log("\nHello from bridgeAPI! 👋\n\n"),
  username: process.env.USER
};
electron.contextBridge.exposeInMainWorld("App", API);
