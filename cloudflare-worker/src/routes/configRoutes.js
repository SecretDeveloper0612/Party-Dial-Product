import { Hono } from 'hono';

const router = new Hono();

router.get('/', (c) => {
  return c.json({
    status: 'success',
    endpoint: c.env.APPWRITE_ENDPOINT || 'https://sgp.cloud.appwrite.io/v1',
    projectId: c.env.APPWRITE_PROJECT_ID || '69ae84bc001ca4edf8c2',
    databaseId: c.env.APPWRITE_DATABASE_ID || '69c2305e000ecd6d04c1',
    venuesCollectionId: c.env.APPWRITE_VENUES_COLLECTION_ID || 'party-dial',
    storageBucketId: c.env.APPWRITE_STORAGE_BUCKET_ID || 'venues_photos',
    razorpayKeyId: String(c.env.RAZORPAY_KEY_ID || '').trim(),
  }, 200);
});

export default router;
