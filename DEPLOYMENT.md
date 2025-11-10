# GitHub Actions Deployment Setup for Frontend

This guide explains how to set up automated deployment of the Shroomp Angular UI to Google Cloud Run.

## Prerequisites

- Google Cloud Project with billing enabled
- Artifact Registry repository created
- GitHub repository for this frontend
- Backend service already deployed to Cloud Run

## Setup Steps

### 1. Use the Same Service Account

If you already created a service account for the backend, you can reuse it. Otherwise, create one:

```bash
# Set your project ID
export PROJECT_ID="your-project-id"

# Create service account (skip if already exists)
gcloud iam service-accounts create github-actions \
  --display-name="GitHub Actions Deployment"

# Grant necessary permissions (skip if already done)
gcloud projects add-iam-policy-binding $PROJECT_ID \
  --member="serviceAccount:github-actions@${PROJECT_ID}.iam.gserviceaccount.com" \
  --role="roles/run.admin"

gcloud projects add-iam-policy-binding $PROJECT_ID \
  --member="serviceAccount:github-actions@${PROJECT_ID}.iam.gserviceaccount.com" \
  --role="roles/artifactregistry.writer"

gcloud projects add-iam-policy-binding $PROJECT_ID \
  --member="serviceAccount:github-actions@${PROJECT_ID}.iam.gserviceaccount.com" \
  --role="roles/iam.serviceAccountUser"

# Create key (skip if already downloaded)
gcloud iam service-accounts keys create github-actions-key.json \
  --iam-account=github-actions@${PROJECT_ID}.iam.gserviceaccount.com
```

### 2. Add GitHub Secrets

Go to your GitHub repository → Settings → Secrets and variables → Actions → New repository secret

Add the following secrets:

| Secret Name | Description | Example Value |
|-------------|-------------|---------------|
| `GCP_PROJECT_ID` | Your GCP project ID | `my-project-123456` |
| `GCP_REGION` | GCP region for deployment | `us-central1` |
| `GCP_ARTIFACT_REGISTRY` | Artifact Registry repository name | `shroomp` |
| `GCP_SA_KEY` | Content of `github-actions-key.json` | `{ "type": "service_account", ... }` |
| `BACKEND_API_URL` | Your backend Cloud Run URL | `https://shroomp-backend-xxx-uc.a.run.app/items` |

**Important:**
- For `GCP_SA_KEY`, copy the entire contents of the `github-actions-key.json` file
- For `BACKEND_API_URL`, use the full URL of your backend service **including the `/items` path**

### 3. Get Your Backend URL

If you already deployed the backend, get its URL:

```bash
gcloud run services describe shroomp-backend \
  --region us-central1 \
  --format 'value(status.url)'
```

Add `/items` to the end of this URL for the `BACKEND_API_URL` secret. For example:
- Backend URL: `https://shroomp-backend-abc123-uc.a.run.app`
- `BACKEND_API_URL`: `https://shroomp-backend-abc123-uc.a.run.app/items`

### 4. Verify GitHub Action Configuration

The workflow file `.github/workflows/deploy.yml` will:

1. Trigger on:
   - Push to `main` branch
   - Manual workflow dispatch

2. Build the Docker image with Angular + NGINX

3. Push to Artifact Registry with tags:
   - `latest` (always points to most recent)
   - `<commit-sha>` (specific version)

4. Deploy to Cloud Run with:
   - 256Mi memory (lighter than backend)
   - 1 CPU
   - Auto-scaling: 0-10 instances
   - Port 80
   - Public access (unauthenticated)
   - API_URL environment variable set to backend URL

### 5. How the API URL Configuration Works

The frontend uses a build-time configuration to set the backend API URL:

1. **Development**: Uses `http://localhost:8080/items` (from `environment.ts`)
2. **Production Build**: The `BACKEND_API_URL` secret is passed as a build argument
3. **Docker Build**: The placeholder in `environment.prod.ts` is replaced before compilation
4. **Result**: The API URL is baked into the compiled JavaScript

**Note:** Changing the backend URL requires rebuilding and redeploying the image

### 6. Deploy

Push your code to the `main` branch:

```bash
git add .
git commit -m "Add GitHub Actions deployment"
git push origin main
```

Or trigger manually:
- Go to GitHub → Actions → "Deploy to Cloud Run" → Run workflow

### 7. Monitor Deployment

1. Go to GitHub Actions tab to see the workflow progress
2. Once complete, the deployment URL will be shown in the logs
3. Access your UI at: `https://shroomp-frontend-<hash>-uc.a.run.app`

### 8. Test the Integration

After both frontend and backend are deployed:

1. Open the frontend URL in your browser
2. Try creating a mushroom sighting
3. Verify it's saved by checking the backend API:
   ```bash
   curl https://shroomp-backend-xxx-uc.a.run.app/items
   ```

## Configuration Options

### Adjust Cloud Run Resources

Edit `.github/workflows/deploy.yml` to change:

```yaml
--memory 256Mi      # Lighter than backend (can increase if needed)
--cpu 1             # 1 CPU is sufficient for NGINX
--min-instances 0   # Scale to zero when idle
--max-instances 10  # Increase for high traffic
```

### Change Backend URL

To update the backend URL, you need to rebuild with a new `BACKEND_API_URL` secret and redeploy:

1. Update the `BACKEND_API_URL` secret in GitHub
2. Trigger a new deployment (push to main or manual trigger)

Alternatively, for local testing:

```bash
docker build --build-arg API_URL="https://new-backend-url.com/items" -t shroomp-ui:test .
```

### Add CORS Configuration

If you need to restrict CORS on the backend, update the backend's CORS middleware to allow your frontend domain:

```go
w.Header().Set("Access-Control-Allow-Origin", "https://shroomp-frontend-xxx-uc.a.run.app")
```

## Troubleshooting

### Frontend can't reach backend

1. Check CORS settings on backend
2. Verify `BACKEND_API_URL` secret is correct and includes `/items`
3. Check backend is allowing unauthenticated requests
4. Verify backend service is running:
   ```bash
   curl https://shroomp-backend-xxx-uc.a.run.app/items
   ```

### API URL not set correctly

1. Verify `BACKEND_API_URL` secret in GitHub includes the full URL with `/items`:
   ```
   https://shroomp-backend-xxx.run.app/items
   ```
2. Rebuild and redeploy after updating the secret
3. Check the Network tab in browser DevTools to see what URL is being called

### Build fails

- Verify `angular.json` has proper file replacements
- Check that `environment.prod.ts` exists
- Ensure `replace-api-url.sh` is executable

## Local Testing

### Test with local backend:

```bash
npm start
# Opens http://localhost:4200
# Uses localhost:8080 backend automatically
```

### Test Docker build with custom API URL:

```bash
# Build image with local backend
docker build --build-arg API_URL="http://host.docker.internal:8080/items" -t shroomp-ui:test .

# Or build with production backend
docker build --build-arg API_URL="https://shroomp-backend-xxx.run.app/items" -t shroomp-ui:test .

# Run the container
docker run -d -p 8080:80 shroomp-ui:test

# Test
open http://localhost:8080
```

## Cost Estimation

Cloud Run pricing (as of 2025):

**Frontend costs:**
- **CPU**: $0.00002400/vCPU-second
- **Memory**: $0.00000250/GiB-second (256Mi = 0.25GiB)
- **Requests**: $0.40/million requests
- **Free tier**: 2 million requests/month

**Estimated monthly cost for low traffic (~10,000 requests/month):**
- Frontend: **~$0.25 - $1.00/month** (mostly free tier)
- Backend: **~$0.50 - $2.00/month** (mostly free tier)
- **Total: ~$0.75 - $3.00/month**

## Security Recommendations

For production:

1. **Configure CORS properly** on backend (restrict to frontend domain only)
2. **Add authentication** if needed (Firebase Auth, OAuth)
3. **Use custom domains** for both frontend and backend
4. **Enable Cloud Armor** for DDoS protection
5. **Add rate limiting** on the backend
6. **Use HTTPS** (automatic with Cloud Run)
7. **Set up Cloud Monitoring** and alerts

## Architecture Overview

```
User Browser
    ↓
[Cloud Run: shroomp-frontend]
    - Angular App (SPA)
    - NGINX web server
    - Port 80
    ↓ HTTP Requests
[Cloud Run: shroomp-backend]
    - Go REST API
    - Port 8080
    - JSON file storage
```

## Next Steps

- [ ] Add custom domain for frontend
- [ ] Add custom domain for backend
- [ ] Configure CORS to use frontend domain only
- [ ] Set up monitoring and alerts
- [ ] Add staging environment
- [ ] Implement proper database (Cloud SQL/Firestore)
- [ ] Add authentication
- [ ] Set up Cloud CDN for better performance
