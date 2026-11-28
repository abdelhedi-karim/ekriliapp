# ekrilly-immo

## Cloudinary image uploads

House photos are uploaded with Cloudinary's unsigned image upload endpoint. Create an unsigned upload preset in Cloudinary, then add these values to `.env.local`:

```env
REACT_APP_CLOUDINARY_CLOUD_NAME=dqmhtibfm
REACT_APP_CLOUDINARY_UPLOAD_PRESET=ekrilly_unsigned
```

Restart the development server after changing `.env.local`. Do not put a Cloudinary API secret in frontend environment variables.