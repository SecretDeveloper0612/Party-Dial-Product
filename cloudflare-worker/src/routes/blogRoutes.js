import { Hono } from 'hono';
import * as blogController from '../controllers/blogController';

const router = new Hono();

router.get('/', blogController.listBlogs);
router.get('/:slugOrId', blogController.getBlogBySlugOrId);
router.post('/', blogController.createBlog);
router.put('/:id', blogController.updateBlog);
router.delete('/:id', blogController.deleteBlog);

export default router;
