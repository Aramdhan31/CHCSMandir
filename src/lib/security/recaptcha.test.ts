import assert from "node:assert/strict";
import test from "node:test";
import { recaptchaVerdict } from "./recaptcha.ts";

const hosts = ["www.chcstemple.org.uk", "chcstemple.org.uk", "localhost"];

test("a high score for this site and action is accepted", () => {
  assert.equal(
    recaptchaVerdict(
      { success: true, hostname: "www.chcstemple.org.uk", score: 0.9, action: "contact" },
      hosts,
      "contact",
    ),
    true,
  );
  assert.equal(
    recaptchaVerdict(
      { success: true, hostname: "CHCSTEMPle.org.uk", score: 0.5, action: "membership" },
      hosts,
      "membership",
    ),
    true,
  );
});

test("a low score, wrong action, or another website is rejected", () => {
  assert.equal(
    recaptchaVerdict(
      { success: true, hostname: "www.chcstemple.org.uk", score: 0.4, action: "contact" },
      hosts,
      "contact",
    ),
    false,
  );
  assert.equal(
    recaptchaVerdict(
      { success: true, hostname: "www.chcstemple.org.uk", score: 0.9, action: "membership" },
      hosts,
      "contact",
    ),
    false,
  );
  assert.equal(
    recaptchaVerdict(
      { success: false, hostname: "www.chcstemple.org.uk", score: 0.9, action: "contact" },
      hosts,
      "contact",
    ),
    false,
  );
  assert.equal(
    recaptchaVerdict({ success: true, hostname: "evil.example", score: 0.9, action: "contact" }, hosts, "contact"),
    false,
  );
  assert.equal(recaptchaVerdict({ success: true, hostname: "www.chcstemple.org.uk", action: "contact" }, hosts, "contact"), false);
});
