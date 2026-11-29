//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of api_client;

class CardDto {
  /// Returns a new [CardDto] instance.
  CardDto({
    required this.merchantId,
    required this.stamps,
    required this.token,
  });

  String merchantId;

  num stamps;

  String token;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CardDto &&
          other.merchantId == merchantId &&
          other.stamps == stamps &&
          other.token == token;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (merchantId.hashCode) + (stamps.hashCode) + (token.hashCode);

  @override
  String toString() =>
      'CardDto[merchantId=$merchantId, stamps=$stamps, token=$token]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
    json[r'merchantId'] = this.merchantId;
    json[r'stamps'] = this.stamps;
    json[r'token'] = this.token;
    return json;
  }

  /// Returns a new [CardDto] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static CardDto? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'merchantId'),
            'Required key "CardDto[merchantId]" is missing from JSON.');
        assert(json[r'merchantId'] != null,
            'Required key "CardDto[merchantId]" has a null value in JSON.');
        assert(json.containsKey(r'stamps'),
            'Required key "CardDto[stamps]" is missing from JSON.');
        assert(json[r'stamps'] != null,
            'Required key "CardDto[stamps]" has a null value in JSON.');
        assert(json.containsKey(r'token'),
            'Required key "CardDto[token]" is missing from JSON.');
        assert(json[r'token'] != null,
            'Required key "CardDto[token]" has a null value in JSON.');
        return true;
      }());

      return CardDto(
        merchantId: mapValueOfType<String>(json, r'merchantId')!,
        stamps: num.parse('${json[r'stamps']}'),
        token: mapValueOfType<String>(json, r'token')!,
      );
    }
    return null;
  }

  static List<CardDto> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <CardDto>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = CardDto.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, CardDto> mapFromJson(dynamic json) {
    final map = <String, CardDto>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = CardDto.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of CardDto-objects as value to a dart map
  static Map<String, List<CardDto>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<CardDto>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = CardDto.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'merchantId',
    'stamps',
    'token',
  };
}
