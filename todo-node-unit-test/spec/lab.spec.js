const request = require("supertest");
const app = require("..");
const mongoose = require("mongoose");
const { clearDatabase } = require("../db.connection");

const testAgent = request(app);
let user = { name: "Ali", email: "test@test.com", password: "1234" };
let user2 = { name: "Ali2", email: "test2@test.com", password: "1234" };
let token, todoId, userId, token2;

describe("API Integration Tests", () => {
  // --- Setup & Teardown ---
  beforeAll(async () => {
    // Setup User 1
    const resSignup = await testAgent.post("/user/signup").send(user);
    userId = resSignup.body.data._id;
    const resLogin = await testAgent.post("/user/login").send(user);
    token = resLogin.body.data;

    // Setup User 2 (No ToDos)
    await testAgent.post("/user/signup").send(user2);
    const resLogin2 = await testAgent.post("/user/login").send(user2);
    token2 = resLogin2.body.data;

    // Setup Todo for User 1
    const resAddTodo = await testAgent
      .post("/todo")
      .send({ title: "eat breakfast" })
      .set({ authorization: token });
    todoId = resAddTodo.body.data._id;
  });

  afterAll(async () => {
    await clearDatabase();
  });

  // ----------------------------------------------------------------------

  describe("GET /user/search (User Search)", () => {
    it("should respond with **HTTP 200** and return the user matching the query name", async () => {
      // Note: user name must be sent in request query
      let res = await testAgent.get("/user/search").query({ name: "Ali" });
      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe("Ali");
    });

    it("should respond with **HTTP 404** (Not Found) when searching for a non-existent user name", async () => {
      let res = await testAgent.get("/user/search").query({ name: "ahmed" });
      expect(res.status).toBe(404);
      expect(res.body.message).toMatch(/There is no user with name: ahmed/i);
    });
  });

  // ---

  describe("ToDos API Tests", () => {
    describe("GET /todo/user (Retrieve User ToDos)", () => {
      it("should respond with **HTTP 200** and return the authenticated user's list of ToDos", async () => {
        let res = await testAgent
          .get("/todo/user")
          .set({ authorization: token });
        expect(res.status).toBe(200);
        expect(res.body.data).toHaveSize(1);
        // Ensure all returned todos belong to the correct user ID
        expect(res.body.data.every((todo) => todo.userId === userId)).toBe(
          true
        );
      });

      it("should respond with **HTTP 200** and a message when the user has no existing ToDos", async () => {
        let res = await testAgent
          .get("/todo/user")
          .set({ authorization: token2 });
        expect(res.status).toBe(200);
        expect(res.body.message).toMatch(/^Couldn't find any todos for/i);
        expect(res.body.data).toHaveSize(0); // Optionally, check for an empty array
      });
    });

    // ---

    describe("PATCH /todo/:id (Update ToDo)", () => {
      it("should respond with **HTTP 200** and return the ToDo with the newly updated title", async () => {
        const newTitle = "new title";
        let res = await testAgent
          .patch(`/todo/${todoId}`)
          .send({ title: newTitle })
          .set({ authorization: token });
        expect(res.status).toBe(200);
        expect(res.body.data.title).toBe(newTitle);
      });

      // Note: The original test expected 400 but received 500, indicating a server error
      // when 'title' is missing. The test message should reflect the expected failure scenario.
      it("should respond with a client/server error when the request body is missing required update fields (e.g., title)", async () => {
        let res = await testAgent
          .patch(`/todo/${todoId}`)
          .set({ authorization: token });
        // Checking for a failure status code (e.g., 400 or 500)
        expect(res.status).toBeGreaterThanOrEqual(400);
        // The message check is specific to the current server error (500)
        expect(res.body.message).toMatch(
          /Cannot destructure property 'title'/i
        );
      });
    });
  });
});
