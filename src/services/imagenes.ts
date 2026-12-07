import {
  Camera,
  CameraResultType,
  CameraSource
} from '@capacitor/camera';

import jsQR from 'jsqr';

export async function seleccionarImagen(
  desdeCamara: boolean
) {
  const foto = await Camera.getPhoto({
    quality: 85,
    width: 1600,
    height: 1600,
    allowEditing: false,
    resultType: CameraResultType.DataUrl,
    source: desdeCamara
      ? CameraSource.Camera
      : CameraSource.Photos
  });

  if (!foto.dataUrl) {
    throw new Error('No se pudo obtener la imagen.');
  }

  return foto.dataUrl;
}

export function leerArchivo(
  archivo: File
): Promise<string> {

  return new Promise((resolve, reject) => {

    if (archivo.size > 6 * 1024 * 1024) {
      reject(new Error('La imagen supera los 6 MB.'));
      return;
    }

    const lector = new FileReader();

    lector.onload = () => {
      resolve(String(lector.result));
    };

    lector.onerror = () => {
      reject(new Error('No se pudo leer la imagen.'));
    };

    lector.readAsDataURL(archivo);

  });
}

export function leerQR(
  imagen: string
): Promise<string> {

  return new Promise((resolve, reject) => {

    const foto = new Image();

    foto.onload = () => {

      const canvas = document.createElement('canvas');

      canvas.width = foto.naturalWidth;
      canvas.height = foto.naturalHeight;

      const contexto = canvas.getContext('2d');

      if (!contexto) {
        reject(new Error('No se pudo procesar la imagen.'));
        return;
      }

      contexto.drawImage(foto, 0, 0);

      const datos = contexto.getImageData(
        0,
        0,
        canvas.width,
        canvas.height
      );

      const codigo = jsQR(
        datos.data,
        datos.width,
        datos.height
      );

      if (!codigo) {
        reject(new Error('No se encontró un código QR.'));
        return;
      }

      resolve(codigo.data);

    };

    foto.onerror = () => {
      reject(new Error('Imagen inválida.'));
    };

    foto.src = imagen;

  });
}