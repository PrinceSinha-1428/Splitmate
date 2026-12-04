interface Backendoptions {
   host: string;
   port: number;
}


export class Backend {

   constructor(private readonly backendOptions: Backendoptions){}

   get host(): string {
      return this.backendOptions.host
   }
   get port(): number {
      return this.backendOptions.port
   }
   get url(): string {
      return `http://${this.backendOptions.host}:${this.backendOptions.port}`
   }
}