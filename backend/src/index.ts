import cluster from "node:cluster";
import { env } from "./config/env";
import os from 'node:os';
import { server } from "./app";

const cpuNum = os.availableParallelism();


if(env.node_env === 'production'){
   if(cluster.isPrimary){
      for(let i=1; i<=cpuNum; i++){
         cluster.fork();
      }
   } else {
      server.listen();
   }
} else {
   server.listen();
}