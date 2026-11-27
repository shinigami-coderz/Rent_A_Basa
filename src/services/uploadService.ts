import { apiRequest } from "@/lib/apiClient";

export interface ImageKitAuthParams {
  token: string;
  expire: number;
  signature: string;
  publicKey: string;
  urlEndpoint: string;
}

export interface UploadedImageResult {
  url: string;
  fileId: string;
  thumbnailUrl?: string;
}

export const uploadService = {
  async getAuthParameters(): Promise<ImageKitAuthParams> {
    return apiRequest<ImageKitAuthParams>("/api/v1/uploads/imagekit-auth");
  },

  async uploadFileDirect(
    file: File,
    folder = "/rent_a_basa/listings"
  ): Promise<UploadedImageResult> {
    const { token, expire, signature, publicKey } =
      await this.getAuthParameters();

    const formData = new FormData();
    formData.append("file", file);
    formData.append("fileName", `upload_${Date.now()}_${file.name}`);
    formData.append("publicKey", publicKey);
    formData.append("signature", signature);
    formData.append("expire", String(expire));
    formData.append("token", token);
    formData.append("folder", folder);

    const uploadRes = await fetch(
      "https://upload.imagekit.io/api/v1/files/upload",
      {
        method: "POST",
        body: formData,
      }
    );

    if (!uploadRes.ok) {
      throw new Error(`Image upload failed (${uploadRes.status})`);
    }

    const uploaded = (await uploadRes.json()) as {
      url: string;
      fileId: string;
      thumbnailUrl?: string;
    };

    return {
      url: uploaded.url,
      fileId: uploaded.fileId,
      thumbnailUrl: uploaded.thumbnailUrl,
    };
  },
};
