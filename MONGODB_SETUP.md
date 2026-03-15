## 🗄️ MongoDB Setup Options

Since Docker isn't available, here are your options:

### Option 1: MongoDB Atlas (Cloud) - RECOMMENDED ⭐

This is the easiest option - no local installation needed!

1. **Create Free Account**
   - Go to: https://www.mongodb.com/cloud/atlas
   - Sign up (free tier available)

2. **Create a Cluster**
   - Click "Create" → "Build a Cluster"
   - Choose "M0 Free" (perfect for development)
   - Select region close to you
   - Click "Create Cluster" (takes ~3-5 minutes)

3. **Get Connection String**
   - Click "Connect" button
   - Select "Drivers"
   - Copy the connection string (looks like):
   ```
   mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/textile?retryWrites=true&w=majority
   ```

4. **Update .env**
   - Open `d:\textile\backend\.env`
   - Replace this line:
   ```env
   MONGODB_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/textile?retryWrites=true&w=majority
   ```

---

### Option 2: Local MongoDB (Windows)

1. **Download MongoDB Community Edition**
   - Go to: https://www.mongodb.com/try/download/community
   - Select Windows
   - Download MSI installer

2. **Install**
   - Run the installer
   - Choose "Complete" installation
   - Select "Install MongoDB as a Windows Service"

3. **Start MongoDB**
   ```powershell
   net start MongoDB
   ```

4. **Verify Connection**
   ```powershell
   mongosh  # Should connect to localhost:27017
   ```

---

### Option 3: MongoDB Community Server (Alternative)

Using Chocolatey (if installed):
```powershell
choco install mongodb-community
```

---

## 🚀 Quick Start with Atlas (Recommended)

After getting MongoDB Atlas connection string:

```powershell
# Navigate to backend
cd d:\textile\backend

# Edit .env file with your MongoDB Atlas URI
notepad .env

# Start the server
npm run dev

# You should see:
# ✓ MongoDB connected successfully
# ╔════════════════════════════════════════════╗
# ║  🛍️  Textile Backend Server Started 🛍️   ║
# ║  http://localhost:5000                     ║
# ╚════════════════════════════════════════════╝
```

---

## 📝 MongoDB Atlas Connection String Format

```
mongodb+srv://USERNAME:PASSWORD@CLUSTER.mongodb.net/DATABASE?retryWrites=true&w=majority
```

Replace:
- `USERNAME` - Your database user (created during setup)
- `PASSWORD` - Your database password
- `CLUSTER` - Your cluster name
- `DATABASE` - Database name (use: `textile`)

---

## ✅ Test MongoDB Connection

After setting up, test with:

```powershell
# Start backend
cd d:\textile\backend
npm run dev

# In another terminal, test API
curl http://localhost:5000/health
```

Expected response:
```json
{
  "status": "OK",
  "timestamp": "2026-02-15T...",
  "uptime": 12.345
}
```

---

##❓ Issues?

**Connection refused:** MongoDB not running
- **Local**: Run `net start MongoDB`
- **Atlas**: Check connection string in .env

**Authentication failed:** Wrong credentials
- **Atlas**: Reset password in Security tab

**"textile" database missing:** That's OK!
- MongoDB will create it automatically on first write

---

**Which option do you prefer?**
1. MongoDB Atlas (Cloud) - NO installation needed
2. Local MongoDB - Full control, offline capable
