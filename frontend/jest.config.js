module.exports = {
  testEnvironment: "jsdom",
  setupFilesAfterSetup: ["<rootDir>/jest.setup.ts"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/$1",
    "^@/components/(.*)$": "<rootDir>/components/$1",
    "^@/lib/(.*)$": "<rootDir>/lib/$1",
    "\\.(css|scss|png|jpg|jpeg|gif|svg)$": "<rootDir>/__mocks__/styleMock.js"
  },
  testMatch: ["**/*.test.{ts,tsx}"],
  transform: {
    "^.+\\.(ts|tsx)$": ["ts-jest", { tsconfig: "tsconfig.json", useESM: false, isolatedModules: true }]
  },
  transformIgnorePatterns: [
    "node_modules/(?!(recharts|@testing-library|victory-vendor|d3|d3-scale|d3-array|d3-shape|d3-time|d3-interpolate|d3-ease|d3-timer|d3-path|d3-scale-chromatic|d3-geo|d3-quadtree|d3-delaunay|d3-force|d3-format|d3-selection|d3-dispatch|d3-color|d3-transition|d3-zoom|d3-drag|d3-brush|d3-contour|d3-hierarchy|d3-random|d3-voronoi|d3-chord|d3-sankey|internmap|@turf|leaflet)/)"
  ],
  collectCoverageFrom: [
    "app/**/*.{ts,tsx}",
    "components/**/*.{ts,tsx}",
    "lib/**/*.{ts,tsx}",
    "!**/*.d.ts",
    "!**/node_modules/**",
  ],
};