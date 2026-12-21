export interface LocationInfo {
  name: string;
  pincode?: string;
  district: string;
  state: string;
}

export async function resolveLocation(query: string): Promise<LocationInfo | null> {
  if (!query) return null;
  try {
    const formattedQuery = query.replace(/-/g, ' ');
    const response = await fetch(`https://api.postalpincode.in/postoffice/${encodeURIComponent(formattedQuery)}`, {
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) return null;
    const data = await response.json();

    if (Array.isArray(data) && data[0]?.Status === "Success" && Array.isArray(data[0]?.PostOffice) && data[0].PostOffice[0]) {
      const topMatch = data[0].PostOffice[0];
      return {
        name: topMatch.Name,
        pincode: topMatch.Pincode,
        district: topMatch.District,
        state: topMatch.State
      };
    }
  } catch (error) {
    // Avoid logging rate-limit/HTML errors from the postal api during static build
    if (!(error instanceof SyntaxError && error.message.includes('Unexpected token'))) {
      console.error("Location Resolution Error:", error);
    }
  }
  return null;
}
