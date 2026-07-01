import { io } from "socket.io-client";
import { SERVER_URL } from "./config";

// autoConnect:false so we connect only after the user logs in.
export const socket = io(SERVER_URL, { autoConnect: false, transports: ["websocket"] });
