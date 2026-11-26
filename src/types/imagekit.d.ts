declare module "imagekit" {
  export interface ImageKitConfig {
    publicKey: string;
    privateKey: string;
    urlEndpoint: string;
  }

  export interface AuthParameters {
    token: string;
    expire: number;
    signature: string;
  }

  export default class ImageKit {
    constructor(config: ImageKitConfig);
    getAuthenticationParameters(token?: string, expire?: number): AuthParameters;
  }
}
