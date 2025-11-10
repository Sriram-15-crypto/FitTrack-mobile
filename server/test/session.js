import request from "supertest";
import app from "../server.js";
import mongoose from "mongoose";
import Session from "../models/Session.js";
import User from "../models/User.js";

let token, userId;

beforeAll(async () => {
  await mongoose.connect("mongodb://localhost:27017/fittrack_test");

  const userRes = await request(app)
    .post("/api/auth/register")
    .send({ name: "Test User", email: "test@example.com", password: "password123" });

  token = userRes.body.token;
  userId = userRes.body._id;
});

afterAll(async () => {
  await mongoose.connection.db.dropDatabase();
  await mongoose.disconnect();
});

describe("Session API", () => {
  it("should create a session and calculate total volume", async () => {
    const res = await request(app)
      .post("/api/sessions")
      .set("Authorization", `Bearer ${token}`)
      .send({
        exercises: [
          {
            exercise: "64f6c1bfba1234567890abcd",
            sets: [
              { reps: 10, weight: 50 },
              { reps: 8, weight: 60 },
            ],
          },
        ],
        status: "active",
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.exercises[0].sets.length).toBe(2);

    const totalVolume = res.body.exercises[0].sets.reduce(
      (acc, set) => acc + set.reps * set.weight,
      0
    );
    expect(totalVolume).toBe(10 * 50 + 8 * 60);
  });

  it("should update a session", async () => {
    const session = await Session.findOne({ user: userId });

    const res = await request(app)
      .put(`/api/sessions/${session._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        exercises: [
          {
            exercise: "64f6c1bfba1234567890abcd",
            sets: [{ reps: 12, weight: 55 }],
          },
        ],
        status: "completed",
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe("completed");
    expect(res.body.exercises[0].sets[0].reps).toBe(12);
  });
});
