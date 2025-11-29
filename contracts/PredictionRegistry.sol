// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

/**
 * Prediction Registry Smart Contract
 * Task 18.1: Create smart contract for prediction storage
 * Stores predictions and actual outcomes on Avalanche blockchain for immutability
 * Validates: Requirements 9.1, 9.2
 */

contract PredictionRegistry {
    struct Prediction {
        string predictionId;
        string predictionType; // 'patient_load', 'disease_spike', 'resource_need'
        string hospitalId;
        uint256 predictedValue;
        uint256 confidence;
        uint256 timestamp;
        bool hasOutcome;
        uint256 actualValue;
        uint256 outcomeTimestamp;
        int256 deviation;
        uint256 accuracy;
    }

    // Mapping from prediction ID to Prediction
    mapping(string => Prediction) public predictions;
    
    // Array to store all prediction IDs for iteration
    string[] public predictionIds;
    
    // Mapping from hospital ID to their prediction IDs
    mapping(string => string[]) public hospitalPredictions;
    
    // Events
    event PredictionStored(
        string indexed predictionId,
        string predictionType,
        string hospitalId,
        uint256 predictedValue,
        uint256 confidence,
        uint256 timestamp
    );
    
    event OutcomeRecorded(
        string indexed predictionId,
        uint256 actualValue,
        int256 deviation,
        uint256 accuracy,
        uint256 timestamp
    );

    /**
     * Task 18.2: Store a new prediction
     */
    function storePrediction(
        string memory _predictionId,
        string memory _predictionType,
        string memory _hospitalId,
        uint256 _predictedValue,
        uint256 _confidence
    ) public {
        require(bytes(predictions[_predictionId].predictionId).length == 0, "Prediction already exists");
        require(_confidence <= 100, "Confidence must be <= 100");

        Prediction memory newPrediction = Prediction({
            predictionId: _predictionId,
            predictionType: _predictionType,
            hospitalId: _hospitalId,
            predictedValue: _predictedValue,
            confidence: _confidence,
            timestamp: block.timestamp,
            hasOutcome: false,
            actualValue: 0,
            outcomeTimestamp: 0,
            deviation: 0,
            accuracy: 0
        });

        predictions[_predictionId] = newPrediction;
        predictionIds.push(_predictionId);
        hospitalPredictions[_hospitalId].push(_predictionId);

        emit PredictionStored(
            _predictionId,
            _predictionType,
            _hospitalId,
            _predictedValue,
            _confidence,
            block.timestamp
        );
    }

    /**
     * Task 18.3: Record actual outcome and calculate accuracy
     */
    function recordOutcome(
        string memory _predictionId,
        uint256 _actualValue
    ) public {
        Prediction storage prediction = predictions[_predictionId];
        require(bytes(prediction.predictionId).length > 0, "Prediction does not exist");
        require(!prediction.hasOutcome, "Outcome already recorded");

        prediction.actualValue = _actualValue;
        prediction.hasOutcome = true;
        prediction.outcomeTimestamp = block.timestamp;

        // Calculate deviation
        if (_actualValue >= prediction.predictedValue) {
            prediction.deviation = int256(_actualValue - prediction.predictedValue);
        } else {
            prediction.deviation = -int256(prediction.predictedValue - _actualValue);
        }

        // Calculate accuracy percentage (100 - deviation percentage)
        uint256 deviationPercentage;
        if (prediction.predictedValue > 0) {
            uint256 absDeviation = _actualValue >= prediction.predictedValue 
                ? _actualValue - prediction.predictedValue 
                : prediction.predictedValue - _actualValue;
            deviationPercentage = (absDeviation * 100) / prediction.predictedValue;
        } else {
            deviationPercentage = _actualValue > 0 ? 100 : 0;
        }

        // Accuracy is 100 - deviation percentage, capped at 0
        prediction.accuracy = deviationPercentage >= 100 ? 0 : 100 - deviationPercentage;

        emit OutcomeRecorded(
            _predictionId,
            _actualValue,
            prediction.deviation,
            prediction.accuracy,
            block.timestamp
        );
    }

    /**
     * Task 18.4: Get prediction by ID
     */
    function getPrediction(string memory _predictionId) 
        public 
        view 
        returns (
            string memory predictionType,
            string memory hospitalId,
            uint256 predictedValue,
            uint256 confidence,
            uint256 timestamp,
            bool hasOutcome,
            uint256 actualValue,
            int256 deviation,
            uint256 accuracy
        ) 
    {
        Prediction memory prediction = predictions[_predictionId];
        require(bytes(prediction.predictionId).length > 0, "Prediction does not exist");

        return (
            prediction.predictionType,
            prediction.hospitalId,
            prediction.predictedValue,
            prediction.confidence,
            prediction.timestamp,
            prediction.hasOutcome,
            prediction.actualValue,
            prediction.deviation,
            prediction.accuracy
        );
    }

    /**
     * Task 18.4: Get all predictions for a hospital
     */
    function getHospitalPredictions(string memory _hospitalId) 
        public 
        view 
        returns (string[] memory) 
    {
        return hospitalPredictions[_hospitalId];
    }

    /**
     * Task 18.4: Get total number of predictions
     */
    function getTotalPredictions() public view returns (uint256) {
        return predictionIds.length;
    }

    /**
     * Task 18.4: Calculate average accuracy for a hospital
     */
    function getHospitalAccuracy(string memory _hospitalId) 
        public 
        view 
        returns (uint256 averageAccuracy, uint256 totalPredictions) 
    {
        string[] memory hospitalPreds = hospitalPredictions[_hospitalId];
        uint256 totalAccuracy = 0;
        uint256 completedPredictions = 0;

        for (uint256 i = 0; i < hospitalPreds.length; i++) {
            Prediction memory pred = predictions[hospitalPreds[i]];
            if (pred.hasOutcome) {
                totalAccuracy += pred.accuracy;
                completedPredictions++;
            }
        }

        if (completedPredictions == 0) {
            return (0, 0);
        }

        averageAccuracy = totalAccuracy / completedPredictions;
        totalPredictions = completedPredictions;
    }

    /**
     * Get prediction IDs in a range (for pagination)
     */
    function getPredictionIdsByRange(uint256 start, uint256 count) 
        public 
        view 
        returns (string[] memory) 
    {
        require(start < predictionIds.length, "Start index out of bounds");
        
        uint256 end = start + count;
        if (end > predictionIds.length) {
            end = predictionIds.length;
        }
        
        string[] memory result = new string[](end - start);
        for (uint256 i = start; i < end; i++) {
            result[i - start] = predictionIds[i];
        }
        
        return result;
    }
}
