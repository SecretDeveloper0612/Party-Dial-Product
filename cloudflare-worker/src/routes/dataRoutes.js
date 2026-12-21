import { Hono } from 'hono';
import { ID, Query } from 'node-appwrite';
import { getAppwriteServices } from '../utils/appwrite';

const router = new Hono();

router.post('/create', async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const { collectionId, data } = body;
    if (!collectionId || !data) {
      return c.json({ status: 'error', message: 'Collection ID and data are required' }, 400);
    }
    const { databases, databaseId } = getAppwriteServices(c.env);
    const collectionsWithCreatedAt = new Set(['leads', 'venues']);
    const documentData = collectionsWithCreatedAt.has(collectionId)
      ? { ...data, createdAt: data.createdAt || new Date().toISOString() }
      : { ...data };
    const document = await databases.createDocument(databaseId, collectionId, ID.unique(), documentData);
    return c.json({ status: 'success', data: document }, 201);
  } catch (error) {
    return c.json({ status: 'error', message: error.message || 'Error creating document' }, error.code && error.code < 600 ? error.code : 500);
  }
});

router.get('/:collectionId', async (c) => {
  try {
    const collectionId = c.req.param('collectionId');
    const url = new URL(c.req.url);
    const appwriteQueries = [];
    for (const [key, value] of url.searchParams.entries()) {
      if (key !== 'queries' && value) {
        appwriteQueries.push(Query.equal(key, value));
      }
    }
    appwriteQueries.push(Query.limit(500));
    const { databases, databaseId } = getAppwriteServices(c.env);
    const documents = await databases.listDocuments(databaseId, collectionId, appwriteQueries);
    return c.json({ status: 'success', data: documents.documents, total: documents.total }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message || 'Error listing documents' }, error.code && error.code < 600 ? error.code : 500);
  }
});

router.get('/:collectionId/:documentId', async (c) => {
  try {
    const collectionId = c.req.param('collectionId');
    const documentId = c.req.param('documentId');
    const { databases, databaseId } = getAppwriteServices(c.env);
    const document = await databases.getDocument(databaseId, collectionId, documentId);
    return c.json({ status: 'success', data: document }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message || 'Error getting document' }, error.code && error.code < 600 ? error.code : 500);
  }
});

router.put('/:collectionId/:documentId', async (c) => {
  try {
    const collectionId = c.req.param('collectionId');
    const documentId = c.req.param('documentId');
    const body = await c.req.json().catch(() => ({}));
    const { databases, databaseId } = getAppwriteServices(c.env);
    const document = await databases.updateDocument(databaseId, collectionId, documentId, body?.data || {});
    return c.json({ status: 'success', data: document }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message || 'Error updating document' }, error.code && error.code < 600 ? error.code : 500);
  }
});

router.delete('/:collectionId/:documentId', async (c) => {
  try {
    const collectionId = c.req.param('collectionId');
    const documentId = c.req.param('documentId');
    const { databases, databaseId } = getAppwriteServices(c.env);
    await databases.deleteDocument(databaseId, collectionId, documentId);
    return c.json({ status: 'success', message: 'Document deleted' }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message || 'Error deleting document' }, error.code && error.code < 600 ? error.code : 500);
  }
});

export default router;
