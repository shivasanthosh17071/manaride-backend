const multer = require("multer")
const { CloudinaryStorage } = require("multer-storage-cloudinary")
const cloudinary = require("../config/cloudinary")

// storage
const storage = new CloudinaryStorage({
  cloudinary,
  params: (req, file) => ({
    folder: "vehicles",
    resource_type: "auto",
    allowed_formats: ["jpg", "jpeg", "png", "pdf"],
  }),
})

const upload = multer({ storage })

module.exports = upload
