import express, { response } from 'express';
import mongoose from 'mongoose';
import taskRoutes from '../routes/taskRoutes.js';
import requireAuth from '../middleware/authMiddleware.js';
import {describe} from '@jest/globals';
import request from "supertest"
import jwt from "jsonwebtoken";

const app = express();
app.use(express.json());
app.use('/api/tasks', requireAuth, taskRoutes);
//const mongodb = MongoMemoryServer.create();
//const dbURI = mongodb.getUri();
mongoose.connect("mongodb://127.0.0.1:27017/Pulse-Ai");

const token = jwt.sign({
    userId:owner,role:"member"
},'some-random-long-string',{expiresIn:"Id"});

describe("Test task based API calls/paths", () => {
     test("Need to create a new task without error",()=>{
        request(app).
        post("api/tasks/").
        set({"Authorization": `Bearer ${token}`}).
        send({
            "title" : "Task 1  from the test API",
            "owner": owner
        });
        expect(response.body.title).toBe("Task 1 from the test API");
        expect(response.body.userId).toBe(owner);

     })
     test("Test title is missing/empty",()=>{


     });
     test("Auth header is missing",()=>{


     });
})