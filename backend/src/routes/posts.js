import { Router } from "express"

const router = Router()

let posts = [
    {
        id: 1,
        title: "Welcome to PulseWorks",
        content: "Share updates and ideas with your team.",
        author: "Admin",
        createdAt: new Date().toISOString(),
    },
    {
        id: 2,
        title: "Getting started",
        content: "Use the Posts page to create and manage updates.",
        author: "Alex",
        createdAt: new Date().toISOString(),
    },
]
let nextId = 3

router.get("/", (req, res) => {
    res.json(posts)
})

router.post("/", (req, res) => {
    const { title, content, author = "Admin" } = req.body
    if (typeof title !== "string" || !title.trim() || typeof content !== "string" || !content.trim()) {
        return res.status(400).json({ message: "Title and content are required." })
    }

    const post = {
        id: nextId++,
        title: title.trim(),
        content: content.trim(),
        author: typeof author === "string" && author.trim() ? author.trim() : "Admin",
        createdAt: new Date().toISOString(),
    }
    posts = [post, ...posts]
    res.status(201).json({ post, posts })
})

router.put("/:id", (req, res) => {
    const postId = Number(req.params.id)
    const existingPost = posts.find(post => post.id === postId)
    if (!existingPost) {
        return res.status(404).json({ message: "Post not found." })
    }

    const { title, content, author } = req.body
    if (title !== undefined && (typeof title !== "string" || !title.trim())) {
        return res.status(400).json({ message: "Title cannot be empty." })
    }
    if (content !== undefined && (typeof content !== "string" || !content.trim())) {
        return res.status(400).json({ message: "Content cannot be empty." })
    }

    const updatedPost = {
        ...existingPost,
        ...(title !== undefined && { title: title.trim() }),
        ...(content !== undefined && { content: content.trim() }),
        ...(typeof author === "string" && author.trim() && { author: author.trim() }),
    }
    posts = posts.map(post => post.id === postId ? updatedPost : post)
    res.json({ post: updatedPost, posts })
})

router.delete("/:id", (req, res) => {
    const postId = Number(req.params.id)
    if (!posts.some(post => post.id === postId)) {
        return res.status(404).json({ message: "Post not found." })
    }

    posts = posts.filter(post => post.id !== postId)
    res.json({ posts })
})

export default router