export type FoodCategory = "food" | "instamart";
export interface CatalogItem {
  id: string;
  name: string;
  pricePaise: number;
  category: FoodCategory;
  available: boolean;
  attribution: "Swiggy";
}
export interface FoodCommerceProvider {
  search(query: string, category: FoodCategory): Promise<CatalogItem[]>;
}
/** Fixture provider for UI development only; no Swiggy API behavior is implied. */
export class MockFoodCommerceProvider implements FoodCommerceProvider {
  async search(query: string, category: FoodCategory): Promise<CatalogItem[]> {
    const fixtures: CatalogItem[] = [
      {
        id: "fixture-food-001",
        name: "Sample meal listing",
        pricePaise: 0,
        category: "food",
        available: true,
        attribution: "Swiggy",
      },
      {
        id: "fixture-grocery-001",
        name: "Sample grocery listing",
        pricePaise: 0,
        category: "instamart",
        available: true,
        attribution: "Swiggy",
      },
    ];
    return fixtures.filter(
      (x) =>
        x.category === category &&
        x.name.toLowerCase().includes(query.toLowerCase()),
    );
  }
}
