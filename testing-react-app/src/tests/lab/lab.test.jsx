import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { formatPrice } from "./formatPrice";
import server from "../../mocks/handlers";
import { render, screen } from "@testing-library/react";

import HeroesFromAPI from "./Heroes";

describe("formatPrice utility function", () => {
  it("should format a number to a string with the default currency symbol ($) and two decimal places", () => {
    expect(formatPrice(1234.5)).toBe("$1,234.50");
  });
  it("should format a number using a custom currency symbol and a specified number of decimal places", () => {
    expect(formatPrice(1234.5, "EGP", 3)).toBe("EGP1,234.500");
  });
  it("should return an empty string when the input value or formatting options are invalid or non-numeric", () => {
    expect(formatPrice("55", "", "55")).toBe("");
  });
});

---

describe("HeroesFromAPI component (API Integration)", () => {
  beforeAll(() => {
    server.listen();
  });
  afterAll(() => {
    server.close();
  });

  it('should display "No heroes available" message when the API returns an empty list (0 heroes)', async () => {
    // This test relies on a mocked scenario where the API returns an empty array.
    render(<HeroesFromAPI />);
    expect(screen.getByText(/No heroes available/i)).toBeInTheDocument();
  });

  it("should render and display the fetched heroes when the API returns a non-empty list", async () => {
    // This test relies on a mocked scenario where the API returns two specific heroes.
    render(<HeroesFromAPI />);
    
    // Check that the two expected heroes are rendered as list items
    const listItems = await screen.findAllByRole("listitem");
    expect(listItems).toHaveLength(2);

    // Verify the content of the rendered heroes
    expect(listItems[0]).toHaveTextContent(/test1/i);
    expect(listItems[1]).toHaveTextContent(/test2/i);
  });
});