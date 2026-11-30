import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import "../lib/i18n";
import i18n from "i18next";
import api from "../lib/api";
import App from "../App";
vi.mock("socket.io-client", () => ({ io: () => ({ on() {}, disconnect() {} }) }));
beforeEach(() => { localStorage.clear(); window.history.pushState({}, "", "/"); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
test("signed-out visitors get the login page", () => {
  render(<App />);
  expect(screen.getByRole("heading", { name: "Log in" })).toBeTruthy();
});
test("first login goes straight to the dashboard", async () => {
  vi.spyOn(api, "post").mockResolvedValue({ data: { token: "x", user: { name: "A", role: "user" } } });
  vi.spyOn(api, "get").mockResolvedValue({ data: { issues: [], total: 0, open: 0, resolved: 0 } });
  render(<App />);
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: "a@b.com" } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: " pw " } });
  fireEvent.click(screen.getByRole("button", { name: "Log in" }));
  expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeTruthy();
  expect(api.post).toHaveBeenCalledWith("/users/login", { email: "a@b.com", password: " pw " });
});
test("every key is translated in all languages", () => {
  for (const l of ["hi", "te"]) for (const [k, v] of Object.entries(i18n.getResourceBundle(l, "translation"))) expect(v, `${l}.${k}`).toBeTruthy();
});
