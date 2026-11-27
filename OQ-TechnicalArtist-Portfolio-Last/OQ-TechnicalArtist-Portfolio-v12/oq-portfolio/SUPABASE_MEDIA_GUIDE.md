# Guía rápida: dónde poner URLs de Supabase para imágenes y videos

Como JSON estándar (`data/projects.json`) no admite comentarios `//`, aquí tienes dónde poner las URLs públicas de **Supabase Storage**:

1. **Portada / miniatura principal del proyecto (`thumbnail`):**
   - `"thumbnail": "https://TU-PROYECTO.supabase.co/storage/v1/object/public/BUCKET/portada.png"`

2. **Videos e imágenes dentro de `sections` (`showcase`, `breakdown`, etc.):**
   - **Video:**
     ```json
     {
       "type": "video",
       "src": "https://TU-PROYECTO.supabase.co/storage/v1/object/public/BUCKET/video.mp4",
       "poster": "https://TU-PROYECTO.supabase.co/storage/v1/object/public/BUCKET/poster.jpg",
       "caption": "Descripción"
     }
     ```
   - **Imagen:**
     ```json
     {
       "type": "image",
       "src": "https://TU-PROYECTO.supabase.co/storage/v1/object/public/BUCKET/imagen.png",
       "caption": "Descripción"
     }
     ```
