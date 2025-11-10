#!/bin/sh
# Replace API_URL_PLACEHOLDER with actual API URL in built files

if [ -z "$API_URL" ]; then
  echo "Error: API_URL environment variable not set"
  exit 1
fi

echo "Replacing API_URL_PLACEHOLDER with: $API_URL"

# Find all JS files in dist and replace the placeholder
find /usr/share/nginx/html -type f -name "*.js" -exec sed -i "s|API_URL_PLACEHOLDER|$API_URL|g" {} +

echo "API URL replacement complete"
