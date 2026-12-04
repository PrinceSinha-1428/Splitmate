import { Backend } from "./class/backend.class";
import { Server } from "./class/server.class";
import { env } from "./config/env";

const backend = new Backend({ host: env.host, port: env.port});

export const server = new Server(backend);