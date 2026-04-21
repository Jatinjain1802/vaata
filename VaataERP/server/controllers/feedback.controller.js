const Feedback = require("../models/feedback.model");

exports.getAllFeedback = async (req, res) => {
    try {
        const feedbacks = await Feedback.getAll();
        res.status(200).json(feedbacks);
    } catch (error) {
        console.error("Error fetching feedback:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};
