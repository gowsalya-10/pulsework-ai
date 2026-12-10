import { io } from "socket.io-client";

const socket = io(window.location.origin, {
    path: "/socket.io/",
    autoConnect: false,
    auth: {
        token: localStorage.getItem("token"),
    }
})
export default socket;
  
